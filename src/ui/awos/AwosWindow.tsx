import React, { useRef } from 'react';
import { Minus, Square, Copy, X } from 'lucide-react';
import { AwosAppId, DesktopWindowBounds } from '../../game/desktop/types';

interface AwosWindowProps {
  appId: AwosAppId;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  isFocused: boolean;
  isMinimized: boolean;
  zIndex: number;
  bounds: DesktopWindowBounds;
  workspaceSize: { width: number; height: number };
  onFocus: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
  onUpdateBounds: (next: DesktopWindowBounds) => void;
  children: React.ReactNode;
}

const MIN_W = 440;
const MIN_H = 300;

export function clampWindowBounds(
  bounds: DesktopWindowBounds,
  workspaceWidth: number,
  workspaceHeight: number,
): DesktopWindowBounds {
  const safeW = Math.max(360, workspaceWidth);
  const safeH = Math.max(260, workspaceHeight);
  const width = Math.min(Math.max(MIN_W, bounds.width), Math.max(MIN_W, safeW - 12));
  const height = Math.min(Math.max(MIN_H, bounds.height), Math.max(MIN_H, safeH - 12));
  const maxX = Math.max(4, safeW - Math.min(width, safeW - 8));
  const maxY = Math.max(4, safeH - Math.min(height, safeH - 8));
  const x = Math.max(4, Math.min(bounds.x, maxX));
  const y = Math.max(4, Math.min(bounds.y, maxY));
  return { ...bounds, x, y, width, height };
}

export function AwosWindow({
  appId,
  title,
  subtitle,
  icon,
  isFocused,
  isMinimized,
  zIndex,
  bounds,
  workspaceSize,
  onFocus,
  onMinimize,
  onToggleMaximize,
  onClose,
  onUpdateBounds,
  children,
}: AwosWindowProps) {
  const dragRef = useRef<{
    mode: 'move' | 'resize-r' | 'resize-b' | 'resize-br';
    startX: number;
    startY: number;
    origin: DesktopWindowBounds;
  } | null>(null);

  const isNarrowViewport = workspaceSize.width > 0 && workspaceSize.width < 820;
  const effectiveMaximized = bounds.maximized || isNarrowViewport;
  const clamped = clampWindowBounds(bounds, workspaceSize.width || 1200, workspaceSize.height || 700);

  const beginDrag = (
    e: React.PointerEvent<HTMLElement>,
    mode: 'move' | 'resize-r' | 'resize-b' | 'resize-br',
  ) => {
    if (e.button !== 0 || effectiveMaximized) return;
    e.stopPropagation();
    onFocus();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origin: clamped,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const wsW = workspaceSize.width || 1200;
    const wsH = workspaceSize.height || 700;

    if (drag.mode === 'move') {
      const next = clampWindowBounds(
        {
          ...drag.origin,
          x: drag.origin.x + dx,
          y: drag.origin.y + dy,
        },
        wsW,
        wsH,
      );
      onUpdateBounds(next);
      return;
    }

    let nextW = drag.origin.width;
    let nextH = drag.origin.height;
    if (drag.mode === 'resize-r' || drag.mode === 'resize-br') {
      nextW = Math.max(MIN_W, Math.min(wsW - drag.origin.x - 4, drag.origin.width + dx));
    }
    if (drag.mode === 'resize-b' || drag.mode === 'resize-br') {
      nextH = Math.max(MIN_H, Math.min(wsH - drag.origin.y - 4, drag.origin.height + dy));
    }
    onUpdateBounds({
      ...drag.origin,
      width: nextW,
      height: nextH,
    });
  };

  const endDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (dragRef.current) {
      dragRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const frameStyle: React.CSSProperties = effectiveMaximized
    ? {
        left: 6,
        top: 6,
        width: Math.max(320, (workspaceSize.width || 1200) - 12),
        height: Math.max(240, (workspaceSize.height || 700) - 12),
        zIndex,
        display: isMinimized ? 'none' : 'flex',
      }
    : {
        left: clamped.x,
        top: clamped.y,
        width: clamped.width,
        height: clamped.height,
        zIndex,
        display: isMinimized ? 'none' : 'flex',
      };

  return (
    <section
      data-testid={`awos-window-${appId}`}
      aria-label={title}
      onMouseDown={onFocus}
      style={frameStyle}
      className={`absolute flex-col overflow-hidden rounded border bg-[#0d141d] shadow-2xl transition-shadow ${
        isFocused ? 'border-slate-500/90 shadow-black/80' : 'border-slate-800/90 shadow-black/50'
      }`}
    >
      {/* Window Title Bar */}
      <header
        onPointerDown={(e) => beginDrag(e, 'move')}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onDoubleClick={onToggleMaximize}
        className={`flex h-9 shrink-0 select-none items-center justify-between border-b px-3 ${
          isFocused
            ? 'border-slate-700/90 bg-[#141d29] text-slate-100'
            : 'border-slate-800/80 bg-[#0f1620] text-slate-400'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className={isFocused ? 'text-teal-300' : 'text-slate-500'}>{icon}</span>
          <span className="truncate text-xs font-semibold tracking-wide">{title}</span>
          {subtitle && (
            <span className="hidden sm:inline truncate text-[11px] text-slate-500">
              · {subtitle}
            </span>
          )}
        </div>

        <div
          className="flex shrink-0 items-center gap-1"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            title="Minimize"
            aria-label={`Minimize ${title}`}
            onClick={onMinimize}
            className="flex h-6 w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-700/70 hover:text-slate-100 cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          {!isNarrowViewport && (
            <button
              type="button"
              title={bounds.maximized ? 'Restore' : 'Maximize'}
              aria-label={`${bounds.maximized ? 'Restore' : 'Maximize'} ${title}`}
              onClick={onToggleMaximize}
              className="flex h-6 w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-700/70 hover:text-slate-100 cursor-pointer"
            >
              {bounds.maximized ? (
                <Copy className="h-3 w-3" />
              ) : (
                <Square className="h-3 w-3" />
              )}
            </button>
          )}
          <button
            type="button"
            title="Close"
            aria-label={`Close ${title}`}
            onClick={onClose}
            className="flex h-6 w-7 items-center justify-center rounded text-slate-400 hover:bg-rose-600/80 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Window Content */}
      <div className="min-h-0 flex-1 overflow-hidden bg-[#0b1118]">{children}</div>

      {/* Resize Handles */}
      {!effectiveMaximized && (
        <>
          <div
            onPointerDown={(e) => beginDrag(e, 'resize-r')}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            className="absolute right-0 top-9 bottom-3 w-1.5 cursor-ew-resize"
          />
          <div
            onPointerDown={(e) => beginDrag(e, 'resize-b')}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            className="absolute bottom-0 left-0 right-3 h-1.5 cursor-ns-resize"
          />
          <div
            onPointerDown={(e) => beginDrag(e, 'resize-br')}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            className="absolute bottom-0 right-0 h-3 w-3 cursor-nwse-resize"
          />
        </>
      )}
    </section>
  );
}
