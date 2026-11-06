import Feather from '@expo/vector-icons/Feather';
import { Children, Fragment, useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { colors, fonts, radius, space, type } from '@/theme';

export type IconName = ComponentProps<typeof Feather>['name'];

export function Icon({ name, size = 20, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  return <Feather name={name} size={size} color={color} />;
}

/** Full-width button. `primary` is the single filled action on a screen. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  busy,
  disabled,
  icon,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'destructive';
  busy?: boolean;
  disabled?: boolean;
  icon?: IconName;
}) {
  const primary = variant === 'primary';
  const fg = primary ? colors.onPrimary : variant === 'destructive' ? colors.danger : colors.ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={busy || disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        primary ? styles.buttonPrimary : styles.buttonSecondary,
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.8 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.buttonInner}>
          {icon ? <Icon name={icon} size={18} color={fg} /> : null}
          <Text style={[type.button, { color: fg }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

/** Round, borderless icon button with a 44 pt touch target. */
export function IconButton({
  name,
  onPress,
  label,
  disabled,
  color = colors.ink,
  badge,
}: {
  name: IconName;
  onPress: () => void;
  label: string;
  disabled?: boolean;
  color?: string;
  badge?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: colors.surfaceRaised }, disabled && { opacity: 0.3 }]}
    >
      <Icon name={name} size={20} color={color} />
      {badge ? <View style={styles.iconBadge} /> : null}
    </Pressable>
  );
}

/** Large in-content title used by the tab screens, with optional trailing actions. */
export function ScreenHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <Text style={type.largeTitle} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? <Text style={[type.caption, { marginTop: space.xxs }]}>{subtitle}</Text> : null}
      </View>
      {actions ? <View style={styles.headerActions}>{actions}</View> : null}
    </View>
  );
}

/** A labelled group of rows on a rounded surface, separated by inset hairlines. */
export function Section({ label, footer, children }: { label?: string; footer?: string; children: ReactNode }) {
  const items = Children.toArray(children).filter(Boolean);
  return (
    <View style={styles.section}>
      {label ? <Text style={[type.label, styles.sectionLabel]}>{label}</Text> : null}
      <View style={styles.sectionBody}>
        {items.map((child, i) => (
          <Fragment key={i}>
            {i > 0 ? <View style={styles.separator} /> : null}
            {child}
          </Fragment>
        ))}
      </View>
      {footer ? <Text style={[type.caption, styles.sectionFooter]}>{footer}</Text> : null}
    </View>
  );
}

export function Row({
  title,
  subtitle,
  leading,
  value,
  trailing,
  chevron,
  destructive,
  onPress,
  onLongPress,
}: {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  value?: string;
  trailing?: ReactNode;
  chevron?: boolean;
  destructive?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
}) {
  const content = (
    <>
      {leading ? <View style={styles.rowLeading}>{leading}</View> : null}
      <View style={{ flex: 1 }}>
        <Text style={[type.headline, destructive && { color: colors.danger }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[type.caption, { marginTop: 2 }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? <Text style={[type.callout, { color: colors.mute }]}>{value}</Text> : null}
      {trailing}
      {chevron ? <Icon name="chevron-right" size={18} color={colors.faint} /> : null}
    </>
  );
  if (!onPress && !onLongPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceRaised }]}
    >
      {content}
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: space.xs }}>
      <Text style={type.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.faint}
        selectionColor={colors.accent}
        cursorColor={colors.accent}
        {...props}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        style={[styles.input, focused && { borderColor: colors.faint }, props.style]}
      />
    </View>
  );
}

/** The site's own favicon, or its initial on a tile when it has none. */
export function Favicon({ url, label, size = 36 }: { url?: string | null; label: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  let host = '';
  try {
    host = url ? new URL(url).host : '';
  } catch {}
  const box: StyleProp<ViewStyle> = [styles.favicon, { width: size, height: size, borderRadius: size * 0.28 }];
  if (!host || failed) {
    const tint = tileTint(host || label);
    return (
      <View style={[box, { backgroundColor: tint.bg }]}>
        <Text style={{ fontFamily: fonts.semibold, fontSize: size * 0.42, color: tint.fg }}>
          {(label.trim()[0] ?? '?').toUpperCase()}
        </Text>
      </View>
    );
  }
  return (
    <View style={box}>
      <Image
        source={{ uri: `https://${host}/favicon.ico` }}
        style={{ width: size * 0.56, height: size * 0.56 }}
        onError={() => setFailed(true)}
      />
    </View>
  );
}

// A muted tint per host, so sites without a favicon are still easy to tell apart.
const TINTS = [
  { bg: '#2a1f17', fg: '#ffb27a' },
  { bg: '#1b2430', fg: '#a0c3ec' },
  { bg: '#241d33', fg: '#c4b5fd' },
  { bg: '#1a2a22', fg: '#8fd3a8' },
  { bg: '#2d1d24', fg: '#f5a3bd' },
  { bg: '#2a2818', fg: '#e8d27a' },
];
function tileTint(key: string) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return TINTS[h % TINTS.length];
}

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={24} color={colors.mute} />
      </View>
      <Text style={[type.title, { textAlign: 'center' }]}>{title}</Text>
      <Text style={[type.callout, { textAlign: 'center', color: colors.mute }]}>{body}</Text>
      {action ? <View style={{ marginTop: space.md, alignSelf: 'stretch' }}>{action}</View> : null}
    </View>
  );
}

export const Dot = ({ color = colors.accent, size = 8 }: { color?: string; size?: number }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
);

const styles = StyleSheet.create({
  button: { minHeight: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  buttonPrimary: { backgroundColor: colors.primary },
  buttonSecondary: { backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.hairline },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  iconButton: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  iconBadge: { position: 'absolute', top: 10, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.xl,
    paddingTop: space.sm,
    paddingBottom: space.lg,
    gap: space.sm,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', marginRight: -space.sm },
  section: { marginHorizontal: space.lg, marginBottom: space['2xl'] },
  sectionLabel: { marginLeft: space.lg, marginBottom: space.sm },
  sectionBody: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' },
  sectionFooter: { marginHorizontal: space.lg, marginTop: space.sm },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.hairline, marginLeft: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingHorizontal: space.lg, paddingVertical: space.md },
  rowLeading: { alignItems: 'center', justifyContent: 'center' },
  input: {
    ...type.body,
    color: colors.ink,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    minHeight: 50,
  },
  favicon: { backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  empty: { alignItems: 'center', gap: space.sm, paddingHorizontal: space['3xl'], paddingVertical: space['4xl'] },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
});
