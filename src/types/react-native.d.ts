declare module 'react-native' {
  import type { ComponentType, ReactNode } from 'react';

  export const View: ComponentType<{ style?: object; children?: ReactNode }>;
  export const Text: ComponentType<{ style?: object; children?: ReactNode }>;
  export const FlatList: ComponentType<{
    data: readonly unknown[];
    keyExtractor: (item: unknown, index: number) => string;
    renderItem: (info: { item: unknown }) => ReactNode;
    ListEmptyComponent?: ReactNode;
  }>;
  export const Pressable: ComponentType<{
    style?: object;
    onPress?: () => void;
    children?: ReactNode;
  }>;
  export const ActivityIndicator: ComponentType<{ color?: string }>;
  export const StyleSheet: { create<T extends Record<string, object>>(s: T): T };
}
