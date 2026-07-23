import { useCallback, useState } from 'react';

export type Photo = {
  id: string;
  uri: string;
};

let nextId = 0;
const makeId = () => `${Date.now()}-${nextId++}`;

export function usePhotoBatch() {
  const [photos, setPhotos] = useState<Photo[]>([]);

  const addPhotos = useCallback((uris: string[]) => {
    setPhotos((current) => [...current, ...uris.map((uri) => ({ id: makeId(), uri }))]);
  }, []);

  const removePhoto = useCallback((id: string) => {
    setPhotos((current) => current.filter((photo) => photo.id !== id));
  }, []);

  const moveUp = useCallback((id: string) => {
    setPhotos((current) => {
      const index = current.findIndex((photo) => photo.id === id);
      if (index <= 0) return current;
      const next = [...current];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });
  }, []);

  const moveDown = useCallback((id: string) => {
    setPhotos((current) => {
      const index = current.findIndex((photo) => photo.id === id);
      if (index === -1 || index >= current.length - 1) return current;
      const next = [...current];
      [next[index], next[index + 1]] = [next[index + 1], next[index]];
      return next;
    });
  }, []);

  const clear = useCallback(() => setPhotos([]), []);

  return { photos, addPhotos, removePhoto, moveUp, moveDown, clear };
}
