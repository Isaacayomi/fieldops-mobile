import {
  createContext,
  useContext,
  useState,
  useLayoutEffect,
  useCallback,
  type PropsWithChildren,
} from 'react';
import { useFocusEffect } from 'expo-router';
import * as SystemUI from 'expo-system-ui';
import { colors } from './tokens';

type Appearance = {
  backgroundColor: string;
  setBackgroundColor: (color: string) => void;
};
const Context = createContext<Appearance>({
  backgroundColor: colors.background,
  setBackgroundColor: () => {},
});
export function ScreenAppearanceProvider({ children }: PropsWithChildren) {
  const [backgroundColor, setBackgroundColor] = useState<string>(
    colors.background,
  );
  useLayoutEffect(() => {
    // Android's transparent status bar can expose the native window behind React.
    // Keep that window aligned with the same focused-screen color as the shell.
    void SystemUI.setBackgroundColorAsync(backgroundColor).catch(
      (error: unknown) => {
        console.warn('Unable to update the native window background.', error);
      },
    );
  }, [backgroundColor]);
  return (
    <Context.Provider value={{ backgroundColor, setBackgroundColor }}>
      {children}
    </Context.Provider>
  );
}
export function useScreenAppearance() {
  return useContext(Context);
}
// Focus, rather than mount order, determines chrome when returning through a stack.
export function FocusedScreenAppearance({
  backgroundColor,
}: {
  backgroundColor: string;
}) {
  const { setBackgroundColor } = useScreenAppearance();
  useFocusEffect(
    useCallback(() => {
      setBackgroundColor(backgroundColor);
    }, [backgroundColor, setBackgroundColor]),
  );
  return null;
}
