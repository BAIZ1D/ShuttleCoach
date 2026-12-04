import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TopCornerControls } from './TopCornerControls';

describe('TopCornerControls', () => {
  it('renders status-dot on Settings button reflecting all 4 offline states', () => {
    const onSelectPersona = vi.fn();
    const onOpenSettings = vi.fn();

    const { rerender } = render(
      <TopCornerControls
        persona="Neutral"
        offlineState="warming"
        onSelectPersona={onSelectPersona}
        onOpenSettings={onOpenSettings}
      />
    );

    const dot = screen.getByTestId('status-dot');
    expect(dot).toBeInTheDocument();
    expect(dot).toHaveAttribute('data-status', 'warming');
    expect(dot.className).toContain('bg-amber-400');

    rerender(
      <TopCornerControls
        persona="INA"
        offlineState="ready"
        onSelectPersona={onSelectPersona}
        onOpenSettings={onOpenSettings}
      />
    );
    expect(screen.getByTestId('status-dot')).toHaveAttribute(
      'data-status',
      'ready'
    );
    expect(screen.getByTestId('status-dot').className).toContain(
      'bg-emerald-400'
    );

    rerender(
      <TopCornerControls
        persona="MAS"
        offlineState="offline"
        onSelectPersona={onSelectPersona}
        onOpenSettings={onOpenSettings}
      />
    );
    expect(screen.getByTestId('status-dot')).toHaveAttribute(
      'data-status',
      'offline'
    );
    expect(screen.getByTestId('status-dot').className).toContain(
      'bg-emerald-400'
    );

    rerender(
      <TopCornerControls
        persona="THA"
        offlineState="preview"
        onSelectPersona={onSelectPersona}
        onOpenSettings={onOpenSettings}
      />
    );
    expect(screen.getByTestId('status-dot')).toHaveAttribute(
      'data-status',
      'preview'
    );
    expect(screen.getByTestId('status-dot').className).toContain(
      'bg-slate-400'
    );

    fireEvent.click(screen.getByLabelText('Open settings'));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('renders plain localized country playstyle names in EN, ID, MS, and compact TH while preserving test IDs', () => {
    const onSelectPersona = vi.fn();
    const { rerender } = render(
      <TopCornerControls
        persona="Neutral"
        offlineState="ready"
        language="en"
        onSelectPersona={onSelectPersona}
        onOpenSettings={vi.fn()}
      />
    );

    expect(screen.getByTestId('persona-pill-Neutral')).toHaveTextContent('All');
    expect(screen.getByTestId('persona-pill-INA')).toHaveTextContent('Indonesia');
    expect(screen.getByTestId('persona-pill-MAS')).toHaveTextContent('Malaysia');
    expect(screen.getByTestId('persona-pill-THA')).toHaveTextContent('Thailand');
    expect(screen.getByTestId('persona-pill-INA').className).toContain(
      'whitespace-nowrap'
    );
    expect(screen.getByTestId('persona-pill-INA').className).toContain('px-2');

    fireEvent.click(screen.getByTestId('persona-pill-INA'));
    expect(onSelectPersona).toHaveBeenCalledWith('INA');

    rerender(
      <TopCornerControls
        persona="INA"
        offlineState="ready"
        language="id"
        onSelectPersona={onSelectPersona}
        onOpenSettings={vi.fn()}
      />
    );
    expect(screen.getByTestId('persona-pill-Neutral')).toHaveTextContent('Semua');
    expect(screen.getByTestId('persona-pill-INA')).toHaveTextContent('Indonesia');
    expect(screen.getByTestId('persona-pill-MAS')).toHaveTextContent('Malaysia');
    expect(screen.getByTestId('persona-pill-THA')).toHaveTextContent('Thailand');
    expect(screen.getByLabelText('Buka pengaturan')).toBeInTheDocument();
    expect(screen.getByTestId('status-dot')).toHaveAttribute(
      'title',
      'Siap Offline'
    );

    rerender(
      <TopCornerControls
        persona="THA"
        offlineState="ready"
        language="th"
        onSelectPersona={onSelectPersona}
        onOpenSettings={vi.fn()}
      />
    );
    expect(screen.getByTestId('persona-pill-Neutral')).toHaveTextContent(
      'ทั้งหมด'
    );
    expect(screen.getByTestId('persona-pill-INA')).toHaveTextContent('อินโดฯ');
    expect(screen.getByTestId('persona-pill-MAS')).toHaveTextContent('มาเลย์');
    expect(screen.getByTestId('persona-pill-THA')).toHaveTextContent('ไทย');
    expect(screen.getByLabelText('เปิดการตั้งค่า')).toBeInTheDocument();
    expect(screen.getByTestId('status-dot')).toHaveAttribute(
      'title',
      'พร้อมใช้งานออฟไลน์'
    );
  });

  it('renders a normal-flow Row 1 header with safe-area top padding and zero fixed positioning', () => {
    render(
      <TopCornerControls
        persona="Neutral"
        offlineState="ready"
        onSelectPersona={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    const header = screen.getByRole('banner');
    expect(header.tagName).toBe('HEADER');
    expect(header.className).toContain('shrink-0');
    expect(header.className).toContain('z-10');
    expect(header.className).toContain('pt-[max(0.75rem,env(safe-area-inset-top))]');
    expect(header.className).not.toContain('fixed');

    for (const persona of ['Neutral', 'INA', 'MAS', 'THA']) {
      expect(screen.getByTestId(`persona-pill-${persona}`)).toBeInTheDocument();
    }

    const settingsBtn = screen.getByLabelText('Open settings');
    expect(settingsBtn.className).toContain('min-h-[48px]');
    expect(settingsBtn.className).toContain('min-w-[48px]');
  });

  it('renders Warm-Neutral Light chrome in Green theme and Matte Broadcast Slate in Dark theme with zero #FACC15', () => {
    const { container, rerender } = render(
      <TopCornerControls
        persona="INA"
        offlineState="ready"
        theme="green"
        onSelectPersona={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    const personaGroup = screen.getByRole('group', {
      name: 'Regional playstyle',
    });
    expect(personaGroup.className).toContain('bg-stone-50/95');
    expect(screen.getByTestId('persona-pill-INA').className).toContain(
      'bg-emerald-700'
    );
    expect(container.innerHTML).not.toContain('#FACC15');

    rerender(
      <TopCornerControls
        persona="INA"
        offlineState="ready"
        theme="dark"
        onSelectPersona={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    expect(personaGroup.className).toContain('bg-slate-900/95');
    expect(screen.getByTestId('persona-pill-INA').className).toContain(
      'bg-emerald-600'
    );
    expect(container.innerHTML).not.toContain('#FACC15');
  });
});
