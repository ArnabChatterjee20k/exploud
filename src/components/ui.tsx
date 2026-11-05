import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { colors, radius, space, type } from '@/theme';

/** Every interactive element is a pill. `primary` is the rare white-filled variant. */
export function Pill({
  label,
  onPress,
  variant = 'outline',
  size = 'md',
  busy,
  style,
  ...rest
}: {
  label: string;
  onPress?: () => void;
  variant?: 'outline' | 'primary';
  size?: 'sm' | 'md';
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
} & Omit<PressableProps, 'style' | 'onPress'>) {
  const primary = variant === 'primary';
  return (
    <Pressable
      hitSlop={size === 'sm' ? 8 : 4}
      onPress={onPress}
      disabled={busy || rest.disabled}
      style={({ pressed }) => [
        styles.pill,
        size === 'sm' ? styles.pillSm : styles.pillMd,
        primary ? styles.pillPrimary : styles.pillOutline,
        pressed && { opacity: 0.7 },
        style,
      ]}
      {...rest}
    >
      {busy ? (
        <ActivityIndicator size="small" color={primary ? colors.onPrimary : colors.ink} />
      ) : (
        <Text style={[type.button, primary && { color: colors.onPrimary }]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function Eyebrow({ children, small, color }: { children: ReactNode; small?: boolean; color?: string }) {
  return <Text style={[small ? type.captionMonoSm : type.captionMono, color ? { color } : null]}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Field(props: TextInputProps) {
  return <TextInput placeholderTextColor={colors.mute} selectionColor={colors.ink} {...props} style={[styles.input, props.style]} />;
}

export const Divider = () => <View style={{ height: 1, backgroundColor: colors.hairline }} />;

const styles = StyleSheet.create({
  pill: { borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  pillMd: { paddingVertical: space.sm + 2, paddingHorizontal: space.lg, minHeight: 44 },
  pillSm: { paddingVertical: space.xs, paddingHorizontal: space.md, minHeight: 32 },
  pillOutline: { backgroundColor: 'transparent', borderColor: colors.pillBorder },
  pillPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
  card: {
    backgroundColor: colors.canvasCard,
    borderColor: colors.hairline,
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: space.xl,
  },
  input: {
    ...type.bodyMd,
    backgroundColor: colors.canvasSoft,
    borderColor: colors.hairline,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
  },
});
