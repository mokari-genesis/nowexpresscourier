import Ionicons from '@expo/vector-icons/Ionicons'
import * as DocumentPicker from 'expo-document-picker'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { useState } from 'react'
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native'

import type { AttachedFile } from '@/features/client/types'
import { colors, radius } from '@/shared/theme'

const maxFileBytes = 5 * 1024 * 1024

type Source = 'camera' | 'library' | 'file'

const sources: { source: Source; label: string; icon: keyof typeof Ionicons.glyphMap }[] =
  [
    { source: 'camera', label: 'Cámara', icon: 'camera-outline' },
    { source: 'library', label: 'Fotos', icon: 'images-outline' },
    { source: 'file', label: 'Archivo', icon: 'document-outline' },
  ]

async function pickFile(source: Source): Promise<AttachedFile | null> {
  if (source === 'file') {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      copyToCacheDirectory: true,
    })
    if (result.canceled) return null
    const asset = result.assets[0]
    if (asset.size && asset.size > maxFileBytes) throw new Error('size')
    return { uri: asset.uri, name: asset.name, mimeType: asset.mimeType ?? null }
  }

  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync()
    if (!permission.granted) throw new Error('camera-permission')
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', quality: 0.7 }
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options)
  if (result.canceled) return null
  const asset = result.assets[0]
  if (asset.fileSize && asset.fileSize > maxFileBytes) throw new Error('size')
  return {
    uri: asset.uri,
    name: asset.fileName ?? `foto-${Date.now()}.jpg`,
    mimeType: asset.mimeType ?? 'image/jpeg',
  }
}

const isImage = (file: AttachedFile) =>
  file.mimeType?.startsWith('image/') && !file.uri.startsWith('mock://')

interface AttachmentFieldProps {
  label: string
  file: AttachedFile | null
  onChange: (file: AttachedFile | null) => void
  busy?: boolean
}

export function AttachmentField({ label, file, onChange, busy }: AttachmentFieldProps) {
  const [picking, setPicking] = useState(false)

  const pick = async (source: Source) => {
    setPicking(true)
    try {
      const picked = await pickFile(source)
      if (picked) onChange(picked)
    } catch (e) {
      const reason = e instanceof Error ? e.message : ''
      Alert.alert(
        'No se pudo adjuntar',
        reason === 'size'
          ? 'El archivo debe ser menor a 5 MB.'
          : reason === 'camera-permission'
            ? 'Permite el acceso a la cámara en Ajustes para tomar la foto.'
            : 'Solo puedes cargar imágenes o archivos PDF.'
      )
    } finally {
      setPicking(false)
    }
  }

  const confirmRemove = () =>
    Alert.alert('Quitar archivo', `¿Quitar ${label.toLowerCase()}?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Quitar', style: 'destructive', onPress: () => onChange(null) },
    ])

  const loading = picking || busy

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        {loading && <ActivityIndicator size="small" color={colors.brand} />}
      </View>

      {file ? (
        <View style={styles.file}>
          {isImage(file) ? (
            <Image source={{ uri: file.uri }} style={styles.thumb} contentFit="cover" />
          ) : (
            <View style={styles.fileIcon}>
              <Ionicons
                name={file.mimeType === 'application/pdf' ? 'document-text' : 'image'}
                size={22}
                color={colors.brand}
              />
            </View>
          )}
          <View style={styles.fileText}>
            <Text numberOfLines={1} style={styles.fileName}>
              {file.name}
            </Text>
            <Text style={styles.fileStatus}>Adjuntado</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Quitar ${label}`}
            disabled={loading}
            onPress={confirmRemove}
            hitSlop={8}
            style={styles.remove}
          >
            <Ionicons name="close" size={18} color={colors.muted} />
          </Pressable>
        </View>
      ) : (
        <View style={styles.sources}>
          {sources.map(item => (
            <Pressable
              key={item.source}
              accessibilityRole="button"
              accessibilityLabel={`${label}: ${item.label}`}
              disabled={loading}
              onPress={() => pick(item.source)}
              style={({ pressed }) => [styles.source, pressed && styles.sourcePressed]}
            >
              <Ionicons name={item.icon} size={20} color={colors.brand} />
              <Text style={styles.sourceLabel}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink },
  sources: { flexDirection: 'row', gap: 8 },
  source: {
    flex: 1,
    minHeight: 64,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.brandFrame,
    backgroundColor: colors.highlight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  sourcePressed: { backgroundColor: colors.brandSoft },
  sourceLabel: { fontSize: 13, fontWeight: '600', color: colors.brand },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  thumb: { width: 44, height: 44, borderRadius: radius.sm },
  fileIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileText: { flex: 1 },
  fileName: { fontSize: 15, fontWeight: '500', color: colors.ink },
  fileStatus: { fontSize: 13, color: colors.success, marginTop: 2 },
  remove: { padding: 6 },
})
