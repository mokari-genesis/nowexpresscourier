import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useSession } from '@/features/auth/session-provider'
import { useIsTablet } from '@/shared/hooks/use-is-tablet'
import { colors, radius } from '@/shared/theme'
import { Button } from '@/shared/ui/button'

const HIGHLIGHTS = [
  'Tu casillero en Miami siempre a la mano',
  'Pre-alerta tus compras y sigue cada paquete',
  'Registro de paquetes con foto para la bodega',
]

export default function LoginScreen() {
  const { signIn } = useSession()
  const isTablet = useIsTablet()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    setError(null)
    setSubmitting(true)
    try {
      await signIn(email, password)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos iniciar sesión.')
      setSubmitting(false)
    }
  }

  const form = (
    <View style={[styles.form, isTablet && styles.formTablet]}>
      {isTablet ? (
        <View style={styles.formHeading}>
          <Text style={styles.title}>Iniciar sesión</Text>
          <Text style={styles.subtitle}>Clientes y personal de bodega</Text>
        </View>
      ) : (
        <View style={styles.brandBlock}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>PN</Text>
          </View>
          <Text style={styles.title}>Prime Now Express</Text>
          <Text style={styles.subtitle}>Ingresa con tu cuenta</Text>
        </View>
      )}

      <View style={styles.field}>
        <Text style={styles.fieldLabel}>Correo</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="username"
          placeholder="tu@correo.com"
          placeholderTextColor={colors.subtle}
          style={styles.input}
        />
      </View>
      <View style={styles.field}>
        <Text style={styles.fieldLabel}>Contraseña</Text>
        <View style={styles.passwordWrap}>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="password"
            textContentType="password"
            placeholder="••••••••"
            placeholderTextColor={colors.subtle}
            style={[styles.input, styles.passwordInput]}
            onSubmitEditing={submit}
            returnKeyType="go"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
            }
            hitSlop={8}
            onPress={() => setShowPassword(shown => !shown)}
            style={styles.passwordToggle}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={22}
              color={colors.muted}
            />
          </Pressable>
        </View>
      </View>

      {error && <Text style={styles.error}>{error}</Text>}

      <Button
        label={submitting ? 'Verificando…' : 'Iniciar sesión'}
        loading={submitting}
        onPress={submit}
      />
      <Pressable accessibilityRole="link" style={styles.forgot}>
        <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
      </Pressable>
    </View>
  )

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, isTablet && styles.scrollTablet]}
          keyboardShouldPersistTaps="handled"
        >
          {isTablet ? (
            <View style={styles.tabletCard}>
              <View style={styles.intro}>
                <View style={[styles.logo, styles.logoInverse]}>
                  <Text style={[styles.logoText, { color: colors.brand }]}>PN</Text>
                </View>
                <Text style={styles.introTitle}>Prime Now Express</Text>
                <Text style={styles.introBody}>
                  Tu courier de Miami a Guatemala. Compra en línea, pre-alerta tus
                  paquetes y recíbelos en tu puerta.
                </Text>
                <View style={styles.highlights}>
                  {HIGHLIGHTS.map(item => (
                    <Text key={item} style={styles.highlight}>
                      ✓ {item}
                    </Text>
                  ))}
                </View>
              </View>
              {form}
            </View>
          ) : (
            form
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  scrollTablet: { alignItems: 'center' },
  tabletCard: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 960,
    minHeight: 520,
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  intro: {
    flex: 1,
    backgroundColor: colors.brand,
    padding: 40,
    justifyContent: 'center',
    gap: 16,
  },
  introTitle: { fontSize: 30, fontWeight: '700', color: '#FFFFFF' },
  introBody: { fontSize: 17, lineHeight: 24, color: 'rgba(255,255,255,0.88)' },
  highlights: { gap: 10, marginTop: 8 },
  highlight: { fontSize: 15, color: '#FFFFFF' },
  form: { gap: 16 },
  formTablet: { flex: 1, padding: 40, justifyContent: 'center' },
  formHeading: { gap: 4, marginBottom: 8 },
  brandBlock: { alignItems: 'center', gap: 6, marginBottom: 16 },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  logoInverse: { backgroundColor: '#FFFFFF' },
  logoText: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  title: { fontSize: 24, fontWeight: '700', color: colors.ink },
  subtitle: { fontSize: 15, color: colors.muted },
  field: { gap: 6 },
  fieldLabel: { fontSize: 14, fontWeight: '600', color: colors.ink },
  input: {
    minHeight: 50,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.text,
  },
  passwordWrap: { justifyContent: 'center' },
  passwordInput: { paddingRight: 52 },
  passwordToggle: { position: 'absolute', right: 4, padding: 10 },
  error: { color: colors.danger, fontSize: 14 },
  forgot: { alignSelf: 'center', padding: 4 },
  forgotText: { color: colors.brand, fontSize: 15, fontWeight: '500' },
})
