'use client';

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from '@/components/ui/sheet';
import { useDrawerStore } from '@/hooks/use-drawer-store';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { X } from 'lucide-react';

const sizeMap = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
  full: 'sm:max-w-full w-screen',
};

export function GlobalDrawer() {
  const { isOpen, title, description, badge, content, footer, icon, headerExtras, size, onClose, closeDrawer } = useDrawerStore();

  return (
    <Sheet open={isOpen} onOpenChange={(open) => {
      if (!open) {
        onClose?.();
        closeDrawer();
      }
    }}>
      <SheetContent 
        side="right" 
        className={cn(
          "p-0 flex flex-col h-full gap-0 [&>button]:hidden",
          sizeMap[size || 'md']
        )}
      >
        <SheetHeader className="px-6 py-4 border-b">
          <div className="flex items-center justify-between w-full gap-4">
            {/* Left Section: X + Avatar/Icon + Info */}
            <div className="flex items-center gap-4 min-w-0">
              <SheetClose className="p-1.5 hover:bg-muted rounded-md transition-colors flex-shrink-0">
                <X className="h-5 w-5 text-muted-foreground" />
              </SheetClose>
              
              {icon && <div className="flex-shrink-0">{icon}</div>}
              
              <div className="flex flex-col min-w-0">
                <SheetTitle className="text-xl font-bold truncate leading-none mb-1.5">
                  {title}
                </SheetTitle>
                <div className="flex items-center gap-2 min-w-0">
                    {badge && <div className="flex-shrink-0">{badge}</div>}
                    {description && (
                      <SheetDescription className="text-xs font-semibold text-muted-foreground truncate uppercase tracking-wide">
                        {description}
                      </SheetDescription>
                    )}
                </div>
              </div>
            </div>

            {/* Right Section: Navigation & Extras */}
            {headerExtras && (
              <div className="flex items-center gap-4 flex-shrink-0">
                {headerExtras}
              </div>
            )}
          </div>
        </SheetHeader>
        
        <div className="flex-1 overflow-hidden relative">
          <ScrollArea className="h-full">
            <div className="p-6">
              {content}
            </div>
          </ScrollArea>
        </div>

        {footer && (
            <div className="p-4 border-t bg-background flex items-center justify-end gap-3 shrink-0 relative z-10 shadow-[0_-4px_10px_rgba(0,0,0,0.03)]">
                {footer}
            </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
