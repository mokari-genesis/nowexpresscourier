import { CameraView, useCameraPermissions } from 'expo-camera'
import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import { Alert, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useIntake } from '@/features/intake/intake-provider'
import { useReadScale } from '@/features/packages/queries'
import { useIsTablet } from '@/shared/hooks/use-is-tablet'
import { colors } from '@/shared/theme'
import {
  CameraHint,
  CameraPermissionPrompt,
  CloseCameraButton,
  ReadingCard,
  ShutterButton,
  ViewfinderFrame,
  cameraOverlay,
} from '@/shared/ui/camera'

type CaptureKind = 'scale' | 'contents'

const copy: Record<
  CaptureKind,
  {
    title: string
    hint: string
    caption: string
    aspectRatio: number
    permission: string
  }
> = {
  scale: {
    title: 'Báscula',
    hint: 'Encuadra la pantalla de la báscula',
    caption: 'FOTO DE BÁSCULA',
    aspectRatio: 1.6,
    permission: 'La app usa la cámara para leer el peso en la pantalla de la báscula.',
  },
  contents: {
    title: 'Contenido',
    hint: 'Toma una foto del contenido del paquete',
    caption: 'FOTO DEL CONTENIDO',
    aspectRatio: 0.9,
    permission: 'La app usa la cámara para guardar una foto del contenido del paquete.',
  },
}

export default function CaptureScreen() {
  const { kind: kindParam } = useLocalSearchParams<{ kind?: string }>()
  const kind: CaptureKind = kindParam === 'contents' ? 'contents' : 'scale'
  const { draft, updateDraft, updateDraftFields } = useIntake()
  const [permission, requestPermission] = useCameraPermissions()
  const cameraRef = useRef<CameraView>(null)
  const [cameraReady, setCameraReady] = useState(false)
  const [taking, setTaking] = useState(false)
  const readScale = useReadScale()
  const isTablet = useIsTablet()
  const text = copy[kind]
  const accent = kind === 'scale' ? colors.cameraScale : undefined
  const busy = taking || readScale.isPending

  if (!draft) return <Redirect href="/" />

  const capture = async () => {
    if (busy) return
    setTaking(true)
    let uri: string | null = null
    if (cameraReady) {
      try {
        const picture = await cameraRef.current?.takePictureAsync({ quality: 0.6 })
        uri = picture?.uri ?? null
      } catch {
        uri = null
      }
    }
    const takenAt = new Date().toISOString()
    setTaking(false)

    if (kind === 'contents') {
      updateDraft({ contentsPhoto: { uri, takenAt } })
      router.back()
      return
    }

    try {
      const result = await readScale.mutateAsync({
        photoUri: uri,
        labelWeightLb: draft.extraction?.fields.weight,
      })
      if (result.status === 'read') {
        updateDraft({ scale: { uri, takenAt, readWeightLb: result.weightLb } })
        updateDraftFields({ weight: result.weightLb })
      } else {
        updateDraft({ scale: { uri, takenAt, readWeightLb: null } })
        Alert.alert('No pudimos leer la báscula', result.reason)
      }
      router.back()
    } catch (e) {
      Alert.alert(
        'No pudimos leer la báscula',
        e instanceof Error ? e.message : 'Intenta de nuevo en unos segundos.'
      )
    }
  }

  if (!permission) {
    return <View style={styles.black} />
  }

  if (!permission.granted) {
    return (
      <CameraPermissionPrompt
        permission={permission}
        requestPermission={requestPermission}
        body={text.permission}
      />
    )
  }

  return (
    <View style={styles.black}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        onCameraReady={() => setCameraReady(true)}
      />

      <SafeAreaView style={styles.overlay}>
        <View style={styles.topBar}>
          <CloseCameraButton />
          <View style={cameraOverlay.pill}>
            <Text style={cameraOverlay.pillText}>{text.title}</Text>
          </View>
          <View style={styles.topBarSpacer} />
        </View>

        <View style={styles.frameArea}>
          <ViewfinderFrame
            active={busy}
            width={isTablet ? '55%' : '86%'}
            maxWidth={isTablet ? 560 : undefined}
            aspectRatio={text.aspectRatio}
            color={accent}
          />
          {readScale.isPending ? (
            <ReadingCard
              title="Leyendo báscula…"
              body="Extrayendo el peso de la pantalla"
            />
          ) : (
            <CameraHint color={accent}>{text.hint}</CameraHint>
          )}
        </View>

        <View style={styles.bottomBar}>
          <ShutterButton
            onPress={capture}
            disabled={busy}
            accessibilityLabel={`Tomar ${text.caption.toLowerCase()}`}
            caption={text.caption}
            color={accent}
          />
        </View>
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  black: { flex: 1, backgroundColor: '#000' },
  overlay: { flex: 1, justifyContent: 'space-between' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  topBarSpacer: { width: 40 },
  frameArea: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 },
  bottomBar: { alignItems: 'center', gap: 10, paddingBottom: 16 },
})
