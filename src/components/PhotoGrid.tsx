import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Photo } from '../hooks/usePhotoBatch';

type Props = {
  photos: Photo[];
  onRemove: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
};

export function PhotoGrid({ photos, onRemove, onMoveUp, onMoveDown }: Props) {
  if (photos.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>No photos yet. Take or upload one to get started.</Text>
      </View>
    );
  }

  return (
    <View style={styles.grid}>
      {photos.map((photo, index) => (
        <View key={photo.id} style={styles.item}>
          <Image source={{ uri: photo.uri }} style={styles.thumbnail} />
          <Text style={styles.pageNumber}>{index + 1}</Text>
          <View style={styles.controls}>
            <Pressable
              style={[styles.controlButton, index === 0 && styles.controlButtonDisabled]}
              onPress={() => onMoveUp(photo.id)}
              disabled={index === 0}
            >
              <Text style={styles.controlText}>▲</Text>
            </Pressable>
            <Pressable
              style={[styles.controlButton, index === photos.length - 1 && styles.controlButtonDisabled]}
              onPress={() => onMoveDown(photo.id)}
              disabled={index === photos.length - 1}
            >
              <Text style={styles.controlText}>▼</Text>
            </Pressable>
            <Pressable style={[styles.controlButton, styles.deleteButton]} onPress={() => onRemove(photo.id)}>
              <Text style={styles.controlText}>✕</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  item: {
    width: 100,
  },
  thumbnail: {
    width: 100,
    height: 100,
    borderRadius: 8,
    backgroundColor: '#eee',
  },
  pageNumber: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    color: '#fff',
    fontSize: 12,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  controlButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
    marginHorizontal: 2,
    backgroundColor: '#e5e5ea',
    borderRadius: 6,
  },
  controlButtonDisabled: {
    opacity: 0.3,
  },
  deleteButton: {
    backgroundColor: '#ffe0e0',
  },
  controlText: {
    fontSize: 12,
  },
  empty: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyText: {
    color: '#888',
    textAlign: 'center',
  },
});
