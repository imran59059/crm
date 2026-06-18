import { create } from 'zustand';
import { ReactNode } from 'react';

interface DrawerState {
  isOpen: boolean;
  title: string;
  description?: string;
  badge?: ReactNode;
  content: ReactNode | null;
  footer?: ReactNode; // Optional fixed footer slot
  icon?: ReactNode;
  headerExtras?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  onClose?: () => void;
  openDrawer: (data: {
    title: string;
    description?: string;
    badge?: ReactNode;
    content: ReactNode;
    footer?: ReactNode;
    icon?: ReactNode;
    headerExtras?: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
    onClose?: () => void;
  }) => void;
  closeDrawer: () => void;
}

export const useDrawerStore = create<DrawerState>((set) => ({
  isOpen: false,
  title: '',
  description: '',
  badge: null,
  content: null,
  footer: null,
  icon: null,
  headerExtras: null,
  size: 'md',
  onClose: undefined,
  openDrawer: ({ title, description, badge, content, footer, icon, headerExtras, size = 'md', onClose }) =>
    set({
      isOpen: true,
      title,
      description,
      badge,
      content,
      footer,
      icon,
      headerExtras,
      size,
      onClose,
    }),
  closeDrawer: () =>
    set({
      isOpen: false,
      content: null,
      footer: null,
      onClose: undefined,
      icon: null,
      headerExtras: null,
      badge: null,
    }),
}));
