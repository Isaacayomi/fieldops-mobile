import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '@/shared/theme/tokens';
import { Text } from './Text';
import { Icon } from './Icon';

export type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const NOOP_TOAST: ToastContextValue = {
  success: () => {},
  error: () => {},
  info: () => {},
};

const ToastContext = createContext<ToastContextValue>(NOOP_TOAST);

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}

const TONE_ACCENT: Record<ToastTone, string> = {
  success: '#059669',
  error: '#DC2626',
  info: colors.cobalt,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastItem | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-16)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counterRef = useRef(0);

  const dismiss = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: -16,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(() => setToast(null));
  }, [opacity, translateY]);

  const show = useCallback(
    (tone: ToastTone, message: string) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      counterRef.current += 1;
      setToast({ id: counterRef.current, tone, message });
      opacity.setValue(0);
      translateY.setValue(-16);
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
      timerRef.current = setTimeout(dismiss, 3000);
    },
    [dismiss, opacity, translateY],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const value: ToastContextValue = {
    success: useCallback((msg: string) => show('success', msg), [show]),
    error: useCallback((msg: string) => show('error', msg), [show]),
    info: useCallback((msg: string) => show('info', msg), [show]),
  };

  return (
    <ToastContext.Provider value={value}>
      <View style={styles.root}>
        {children}
        {toast && (
          <Animated.View
            pointerEvents="box-none"
            style={[
              styles.host,
              {
                top: Math.max(insets.top, 12) + 8,
                opacity,
                transform: [{ translateY }],
              },
            ]}
          >
            <View
              accessibilityRole="alert"
              style={[
                styles.card,
                { borderLeftColor: TONE_ACCENT[toast.tone] },
              ]}
            >
              <View
                style={[
                  styles.dot,
                  { backgroundColor: TONE_ACCENT[toast.tone] },
                ]}
              />
              <Text variant="metadata" style={styles.message} numberOfLines={2}>
                {toast.message}
              </Text>
              <Pressable
                onPress={dismiss}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Dismiss notification"
                style={styles.closeBtn}
              >
                <Icon name="close" color="#CBD5E1" size={14} />
              </Pressable>
            </View>
          </Animated.View>
        )}
      </View>
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  host: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    zIndex: 9999,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#0F172A',
    borderRadius: 14,
    borderLeftWidth: 4,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 14,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  message: {
    flex: 1,
    color: '#F8FAFC',
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  closeBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
});
