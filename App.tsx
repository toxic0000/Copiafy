import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { Directory, File } from 'expo-file-system';

import { usePhotoBatch } from './src/hooks/usePhotoBatch';
import { PhotoGrid } from './src/components/PhotoGrid';
import { ScanFilter, ScanFilterHandle } from './src/components/ScanFilter';
import { generatePdf } from './src/lib/pdf';
import { ensureCameraPermission, ensureMediaLibraryPermission } from './src/lib/permissions';

const FILTER_SIZE = 1200;

function sanitizeFileName(name: string): string {
  const trimmed = name.trim().replace(/[\\/:*?"<>|]+/g, '-');
  return trimmed.length > 0 ? trimmed : 'Document';
}

function defaultPdfName(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `Scan-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

export default function App() {
  const { photos, addPhotos, removePhoto, moveUp, moveDown, clear } = usePhotoBatch();
  const [scanEffect, setScanEffect] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [pdfUri, setPdfUri] = useState<string | null>(null);
  const [pdfName, setPdfName] = useState('');
  const [filterUri, setFilterUri] = useState<string | null>(null);
  const filterRef = useRef<ScanFilterHandle>(null);

  const handleTakePhoto = async () => {
    const granted = await ensureCameraPermission();
    if (!granted) return;

    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 });
    if (!result.canceled) {
      addPhotos(result.assets.map((asset) => asset.uri));
      setPdfUri(null);
    }
  };

  const handleUploadPhoto = async () => {
    const granted = await ensureMediaLibraryPermission();
    if (!granted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.9,
    });
    if (!result.canceled) {
      addPhotos(result.assets.map((asset) => asset.uri));
      setPdfUri(null);
    }
  };

  // Renders each photo through the off-screen ScanFilter (one at a time, via `filterUri`)
  // and captures a filtered copy before handing everything to the PDF builder.
  const applyScanFilter = (uri: string): Promise<string> =>
    new Promise((resolve, reject) => {
      setFilterUri(uri);
      // Wait a tick for ScanFilter to mount/update with the new uri before capturing.
      requestAnimationFrame(async () => {
        try {
          if (!filterRef.current) throw new Error('Filter not mounted');
          const captured = await filterRef.current.capture();
          resolve(captured);
        } catch (err) {
          reject(err);
        }
      });
    });

  const handleCreatePdf = async () => {
    if (photos.length === 0) return;
    setBusy(true);
    setPdfUri(null);
    try {
      let uris = photos.map((p) => p.uri);
      if (scanEffect) {
        const filtered: string[] = [];
        for (const uri of uris) {
          filtered.push(await applyScanFilter(uri));
        }
        uris = filtered;
      }
      const uri = await generatePdf(uris);
      setPdfUri(uri);
      setPdfName(defaultPdfName());
    } catch (err) {
      Alert.alert('Could not create PDF', err instanceof Error ? err.message : String(err));
    } finally {
      setFilterUri(null);
      setBusy(false);
    }
  };

  // Renames the generated PDF in place to match the user-chosen name, then returns
  // the File pointing at its (possibly updated) location.
  const getRenamedPdfFile = (): File => {
    if (!pdfUri) throw new Error('No PDF to save');
    const file = new File(pdfUri);
    const desiredName = `${sanitizeFileName(pdfName)}.pdf`;
    if (file.name !== desiredName) {
      file.rename(desiredName);
      setPdfUri(file.uri);
    }
    return file;
  };

  const handleShare = async () => {
    if (!pdfUri) return;
    setActionBusy(true);
    try {
      const file = getRenamedPdfFile();
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
      } else {
        Alert.alert('Sharing unavailable', `Your PDF was saved at:\n${file.uri}`);
      }
    } catch (err) {
      Alert.alert('Could not share PDF', err instanceof Error ? err.message : String(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleDownload = async () => {
    if (!pdfUri) return;
    setActionBusy(true);
    try {
      const file = getRenamedPdfFile();
      const directory = await Directory.pickDirectoryAsync();
      await file.copy(directory);
      Alert.alert('PDF saved', `Saved "${file.name}" to the selected folder.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (!/cancel/i.test(message)) {
        Alert.alert('Could not save PDF', message);
      }
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Photo → PDF</Text>

        <View style={styles.row}>
          <Pressable style={styles.button} onPress={handleTakePhoto} disabled={busy}>
            <Text style={styles.buttonText}>Take Photo</Text>
          </Pressable>
          <Pressable style={styles.button} onPress={handleUploadPhoto} disabled={busy}>
            <Text style={styles.buttonText}>Upload Photo</Text>
          </Pressable>
        </View>

        <PhotoGrid photos={photos} onRemove={removePhoto} onMoveUp={moveUp} onMoveDown={moveDown} />

        {photos.length > 0 && (
          <>
            <View style={styles.filterRow}>
              <Text style={styles.filterLabel}>Scan effect (photocopy)</Text>
              <Switch value={scanEffect} onValueChange={setScanEffect} disabled={busy} />
            </View>

            <Pressable
              style={[styles.button, styles.primaryButton, busy && styles.buttonDisabled]}
              onPress={handleCreatePdf}
              disabled={busy}
            >
              {busy ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={[styles.buttonText, styles.primaryButtonText]}>Create PDF</Text>
              )}
            </Pressable>

            <Pressable style={styles.clearButton} onPress={clear} disabled={busy}>
              <Text style={styles.clearButtonText}>Clear all photos</Text>
            </Pressable>
          </>
        )}

        {pdfUri && (
          <View style={styles.resultCard}>
            <Text style={styles.resultTitle}>PDF ready</Text>
            <TextInput
              style={styles.nameInput}
              value={pdfName}
              onChangeText={setPdfName}
              placeholder="PDF name"
              editable={!actionBusy}
            />
            <View style={styles.row}>
              <Pressable
                style={[styles.button, styles.primaryButton, actionBusy && styles.buttonDisabled]}
                onPress={handleDownload}
                disabled={actionBusy}
              >
                {actionBusy ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={[styles.buttonText, styles.primaryButtonText]}>Download</Text>
                )}
              </Pressable>
              <Pressable
                style={[styles.button, styles.primaryButton, actionBusy && styles.buttonDisabled]}
                onPress={handleShare}
                disabled={actionBusy}
              >
                {actionBusy ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={[styles.buttonText, styles.primaryButtonText]}>Share</Text>
                )}
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Off-screen filter target used to render+capture the scan effect one photo at a time. */}
      {filterUri && <ScanFilter ref={filterRef} uri={filterUri} width={FILTER_SIZE} height={FILTER_SIZE} />}

      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    padding: 16,
    paddingTop: 60,
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    backgroundColor: '#e5e5ea',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontWeight: '600',
  },
  primaryButton: {
    backgroundColor: '#007aff',
  },
  primaryButtonText: {
    color: '#fff',
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterLabel: {
    fontSize: 15,
    flex: 1,
    marginRight: 12,
  },
  clearButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  clearButtonText: {
    color: '#ff3b30',
  },
  resultCard: {
    marginTop: 8,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f2f2f7',
    gap: 8,
  },
  resultTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  nameInput: {
    borderWidth: 1,
    borderColor: '#d1d1d6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fff',
    fontSize: 15,
  },
});
