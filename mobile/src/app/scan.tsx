import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera'
import * as Haptics from 'expo-haptics'
import { router, useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native'
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'

import { extractedDraft, manualDraft, useIntake } from '@/features/intake/intake-provider'
import {
  addRead,
  alternateReads,
  bestRead,
  labelBarcodeTypes,
  parseTrackingBarcode,
  type BarcodeRead,
} from '@/features/packages/barcode'
import { useManifests, useReadPackagePhotos } from '@/features/packages/queries'
import type { CapturedPhoto } from '@/features/packages/types'
import { carrierNames } from '@/features/packages/carrier'
import { useIsTablet } from '@/shared/hooks/use-is-tablet'
import { colors, fonts } from '@/shared/theme'
import { Button } from '@/shared/ui/button'
import {
  CameraHint,
  CameraPermissionPrompt,
  CaptureSteps,
  CloseCameraButton,
  ReadingCard,
  ShutterButton,
  StepTransition,
  ViewfinderFrame,
  cameraOverlay,
} from '@/shared/ui/camera'

type Step = 'label' | 'scale'

interface LabelShot extends CapturedPhoto {
  /** The operator chose to continue without a label photo. */
  skipped: boolean
}

const STEPS = ['Etiqueta', 'Báscula'] as const

const READY_MESSAGE = 'Listo, ahora puedes tomar la foto'
const SCALE_READY_MESSAGE = 'Listo, ahora puedes tomar la foto a la báscula'

/** Barcodes from a FedEx Ground Economy label (FedEx + USPS) to exercise the parser. */
const SAMPLE_BARCODES = [
  '(420)33166(92)61290322871727659804',
  '9621091390009881035500385779040725',
]

export default function ScanScreen() {
  /** `retry=label`: retake only the label; the scale photo in the draft is kept. */
  const params = useLocalSearchParams<{ retry?: string }>()
  const [permission, requestPermission] = useCameraPermissions()
  const cameraRef = useRef<CameraView>(null)
  const [cameraReady, setCameraReady] = useState(false)
  const [taking, setTaking] = useState(false)
  const [reads, setReads] = useState<BarcodeRead[]>([])
  const [requestedStep, setRequestedStep] = useState<Step>('label')
  const [labelShot, setLabelShot] = useState<LabelShot | null>(null)
  const { manifestId, draft, setDraft, simulateReadError, setSimulateReadError } =
    useIntake()
  const manifest = useManifests().data?.find(m => m.id === manifestId)
  const readPhotos = useReadPackagePhotos()
  const isTablet = useIsTablet()

  const keptScale = params.retry === 'label' ? (draft?.scale ?? null) : null
  const barcode = bestRead(reads)
  const alternateCount = alternateReads(reads, barcode).length
  const step: Step = requestedStep === 'scale' && labelShot ? 'scale' : 'label'
  const reading = readPhotos.isPending
  const busy = taking || reading

  const takePhoto = async (quality: number) => {
    setTaking(true)
    let uri: string | null = null
    if (cameraReady) {
      try {
        const picture = await cameraRef.current?.takePictureAsync({ quality })
        uri = picture?.uri ?? null
      } catch {
        uri = null
      }
    }
    setTaking(false)
    return { uri, takenAt: new Date().toISOString() }
  }

  const handleBarcode = ({
    type,
    data,
  }: Pick<BarcodeScanningResult, 'type' | 'data'>) => {
    const read = parseTrackingBarcode(type, data)
    const next = read && addRead(reads, read)
    if (!read || !next) return
    setReads(current => addRead(current, read) ?? current)
    if (bestRead(next) !== barcode) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    }
  }

  /** One request for both photos, after the operator has taken them. */
  const processPhotos = async (label: LabelShot, scale: CapturedPhoto) => {
    try {
      const result = await readPhotos.mutateAsync({
        labelPhotoUri: label.uri,
        scalePhotoUri: scale.uri,
        skipLabel: label.skipped,
        barcodeTracking: barcode?.tracking,
        simulateLabelFailure: simulateReadError,
      })
      const base =
        result.label?.status === 'read'
          ? extractedDraft(label.uri, label.takenAt, result.label.extraction, reads)
          : { ...manualDraft(label.uri, reads), photoTakenAt: label.takenAt }
      const readWeightLb = result.scale.status === 'read' ? result.scale.weightLb : null
      setDraft({
        ...base,
        scale: { ...scale, readWeightLb },
        fields: { ...base.fields, weight: readWeightLb ?? '' },
      })
      if (result.label?.status === 'unreadable' && !barcode) {
        router.replace({
          pathname: '/read-error',
          params: { reason: result.label.reason },
        })
        return
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      router.replace('/review')
    } catch (e) {
      Alert.alert(
        'No pudimos leer las fotos',
        e instanceof Error ? e.message : 'Intenta de nuevo en unos segundos.'
      )
    }
  }

  const finishLabel = (shot: LabelShot) => {
    setLabelShot(shot)
    if (keptScale) {
      void processPhotos(shot, keptScale)
      return
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    setRequestedStep('scale')
  }

  const skipLabel = () =>
    finishLabel({ uri: null, takenAt: new Date().toISOString(), skipped: true })

  const retakeLabel = () => {
    setReads([])
    setLabelShot(null)
    setRequestedStep('label')
  }

  const enterWithoutCamera = () => {
    setDraft(manualDraft())
    router.replace('/review')
  }

  const captureLabel = async () => {
    if (busy) return
    const photo = await takePhoto(0.7)
    finishLabel({ ...photo, skipped: false })
  }

  const captureScale = async () => {
    if (busy || !labelShot) return
    const photo = await takePhoto(0.6)
    await processPhotos(labelShot, photo)
  }

  if (!permission) {
    return <View style={styles.black} />
  }

  if (!permission.granted) {
    return (
      <CameraPermissionPrompt
        permission={permission}
        requestPermission={requestPermission}
        body="La app usa la cámara para leer la etiqueta y el peso en la báscula."
      >
        <Button
          label="Llenar datos manualmente"
          variant="inverse"
          onPress={enterWithoutCamera}
        />
      </CameraPermissionPrompt>
    )
  }

  const isLabel = step === 'label'
  const accent = isLabel ? colors.cameraLabel : colors.cameraScale

  return (
    <View style={styles.black}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        onCameraReady={() => setCameraReady(true)}
        barcodeScannerSettings={{ barcodeTypes: [...labelBarcodeTypes] }}
        onBarcodeScanned={isLabel && !busy ? handleBarcode : undefined}
      />

      <SafeAreaView style={styles.overlay}>
        <View style={styles.top}>
          <View style={styles.topBar}>
            <CloseCameraButton />
            <View style={cameraOverlay.pill}>
              <Text style={styles.manifestText}>
                {manifest
                  ? `${manifest.code}${isTablet ? ` · ${manifest.route}` : ''}`
                  : '…'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={isLabel ? skipLabel : retakeLabel}
              disabled={busy}
              style={cameraOverlay.pill}
              hitSlop={8}
            >
              <Text style={cameraOverlay.pillText}>
                {isLabel
                  ? isTablet
                    ? 'Sin etiqueta'
                    : 'Manual'
                  : isTablet
                    ? 'Retomar etiqueta'
                    : 'Etiqueta'}
              </Text>
            </Pressable>
          </View>

          <CaptureSteps
            steps={STEPS}
            current={isLabel ? 0 : 1}
            accents={[colors.cameraLabel, colors.cameraScale]}
          />

          {isLabel && barcode ? (
            <Animated.View
              key={barcode.tracking}
              entering={FadeInDown.springify().damping(14)}
              accessibilityLiveRegion="polite"
              style={styles.barcodeCard}
            >
              <Text style={styles.barcodeCardTitle}>
                ✓ CÓDIGO LEÍDO · {carrierNames[barcode.carrier].toUpperCase()}
              </Text>
              <Text
                style={[
                  styles.barcodeCardTracking,
                  barcode.tracking.length > 24 && styles.barcodeCardTrackingLong,
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
              >
                {barcode.tracking}
              </Text>
              {alternateCount > 0 && (
                <Text style={styles.barcodeCardMeta}>
                  +{alternateCount} tracking más en la etiqueta
                </Text>
              )}
            </Animated.View>
          ) : isLabel ? (
            <View
              style={[cameraOverlay.pill, styles.labelResult, { borderColor: accent }]}
            >
              <Text style={[styles.labelResultIcon, { color: accent }]}>▮▯▮</Text>
              <Text numberOfLines={1} style={styles.labelResultText}>
                Buscando código de barras…
              </Text>
            </View>
          ) : (
            <View
              style={[
                cameraOverlay.pill,
                styles.labelResult,
                !labelShot?.skipped && styles.labelResultDone,
              ]}
            >
              <Text style={styles.labelResultIcon}>{labelShot?.skipped ? '–' : '✓'}</Text>
              <Text numberOfLines={1} style={styles.labelResultText}>
                {labelShot?.skipped
                  ? 'Sin etiqueta · llenarás los datos'
                  : barcode
                    ? `Etiqueta lista · ${barcode.tracking}`
                    : 'Foto de etiqueta lista'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.frameArea}>
          <Animated.View
            key={step}
            entering={FadeIn.duration(350)}
            style={styles.frameWrap}
          >
            <ViewfinderFrame
              active={reading}
              width={isLabel ? (isTablet ? '50%' : '82%') : isTablet ? '55%' : '86%'}
              maxWidth={isTablet ? (isLabel ? 460 : 560) : undefined}
              aspectRatio={isLabel ? 0.78 : 1.6}
              color={accent}
              success={isLabel && !!barcode && !reading}
              successMessage={READY_MESSAGE}
              introMessage={isLabel ? undefined : SCALE_READY_MESSAGE}
            />
          </Animated.View>
          {reading ? (
            <ReadingCard
              title="Leyendo fotos…"
              body={
                labelShot?.skipped
                  ? 'Extrayendo el peso de la báscula'
                  : 'Extrayendo datos de la etiqueta y el peso'
              }
            />
          ) : (
            <CameraHint color={accent}>
              {isLabel
                ? barcode
                  ? READY_MESSAGE
                  : 'Centra la etiqueta y su código de barras'
                : SCALE_READY_MESSAGE}
            </CameraHint>
          )}
        </View>

        <View style={styles.bottomBar}>
          {__DEV__ && isLabel && (
            <View style={[cameraOverlay.pill, styles.devToggle]}>
              <Text style={styles.devToggleLabel}>Simular error de lectura</Text>
              <Switch value={simulateReadError} onValueChange={setSimulateReadError} />
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  SAMPLE_BARCODES.forEach(data =>
                    handleBarcode({ type: 'code128', data })
                  )
                }
                hitSlop={8}
              >
                <Text style={styles.devToggleLabel}>Simular código</Text>
              </Pressable>
            </View>
          )}
          <ShutterButton
            onPress={isLabel ? captureLabel : captureScale}
            disabled={busy}
            accessibilityLabel={
              isLabel ? 'Tomar foto de la etiqueta' : 'Tomar foto de la báscula'
            }
            caption={isLabel ? 'PASO 1 · FOTO DE ETIQUETA' : 'PASO 2 · FOTO DE BÁSCULA'}
            color={accent}
          />
        </View>
      </SafeAreaView>

      <StepTransition
        label={isLabel ? 'Paso 1 · Etiqueta' : 'Paso 2 · Báscula'}
        color={accent}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  black: { flex: 1, backgroundColor: '#000' },
  overlay: { flex: 1, justifyContent: 'space-between' },
  top: { gap: 10, paddingHorizontal: 16, paddingTop: 8 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  manifestText: { color: '#FFFFFF', fontFamily: fonts.mono, fontSize: 13 },
  labelResult: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 8,
    maxWidth: '100%',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  labelResultIcon: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  labelResultDone: { backgroundColor: colors.cameraSuccess },
  barcodeCard: {
    alignSelf: 'center',
    alignItems: 'center',
    maxWidth: '100%',
    gap: 2,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: colors.cameraSuccess,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  barcodeCardTitle: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  barcodeCardTracking: {
    color: '#FFFFFF',
    fontFamily: fonts.mono,
    fontSize: 20,
    fontWeight: '700',
  },
  barcodeCardTrackingLong: { fontSize: 13 },
  barcodeCardMeta: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '600' },
  labelResultText: { color: '#FFFFFF', fontSize: 13, flexShrink: 1 },
  frameWrap: { alignSelf: 'stretch', alignItems: 'center' },
  frameArea: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 },
  bottomBar: { alignItems: 'center', gap: 10, paddingBottom: 16 },
  devToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingRight: 6,
    paddingVertical: 4,
  },
  devToggleLabel: { color: '#FFFFFF', fontSize: 13 },
})
