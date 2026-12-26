"use client";

import { Dices, Download, LayoutDashboard, Menu, Plus, Upload, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { goalProgress, percent } from "@/lib/logic";
import { downloadJson, parseSave } from "@/lib/storage";
import { useSnowball } from "@/lib/store";
import { NewGoalDialog } from "./NewGoalDialog";
import { RollDialog } from "./RollDialog";
import { Toast } from "./Toast";
import { Button } from "./ui/Button";
import { DndContext, closestCenter } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { DragHandle, Sortable, useDragSensors } from "./dnd";

/** Sidebar on desktop, slide-in drawer on phones. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const { openRoll } = useSnowball();

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[280px_minmax(0,1fr)]">
      {/* Phone top bar */}
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-surface/90 px-4 py-2 backdrop-blur lg:hidden">
        <Button variant="ghost" size="icon" aria-label="Open menu" onClick={() => setDrawer(true)}>
          <Menu />
        </Button>
        <Logo />
        <Button variant="accent" size="sm" className="ml-auto" onClick={() => openRoll()}>
          <Dices size={16} /> Roll
        </Button>
      </header>

      {/* Drawer backdrop on phones */}
      {drawer && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setDrawer(false)} />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[280px] border-r border-line bg-surface transition-transform lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${drawer ? "translate-x-0" : "-translate-x-full"}`}
      >
        <Suspense>
          <Sidebar onNavigate={() => setDrawer(false)} />
        </Suspense>
      </aside>

      <main className="min-w-0">{children}</main>

      <RollDialog />
      <Toast />
    </div>
  );
}

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 text-lg font-bold">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-brand-ink">
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
          <circle cx="10" cy="10" r="8" />
        </svg>
      </span>
      Snowball
    </Link>
  );
}

function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const { goals, ready, openRoll, importGoals, notify, reorderGoals } = useSnowball();
  const pathname = usePathname();
  const activeId = useSearchParams().get("id");
  const sensors = useDragSensors();
  const [newOpen, setNewOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const navItem = (active: boolean) =>
    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active ? "bg-brand-soft text-brand" : "text-ink hover:bg-surface-2"}`;

  const onImport = async (file: File) => {
    try {
      const incoming = parseSave(await file.text());
      if (!incoming.length) return notify("No goals found in that file.");
      const { added, replaced } = importGoals(incoming);
      notify(`Imported ${added} new goal${added === 1 ? "" : "s"}${replaced ? `, updated ${replaced}` : ""}.`);
    } catch {
      notify("That file is not a Snowball save file.");
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <Logo />
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Close menu" onClick={onNavigate}>
          <X />
        </Button>
      </div>

      <div className="px-4">
        <Button
          variant="accent"
          size="lg"
          className="w-full justify-center"
          onClick={() => {
            openRoll();
            onNavigate();
          }}
        >
          <Dices size={20} /> Roll a task
        </Button>
      </div>

      <nav className="mt-5 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3">
        <Link href="/" onClick={onNavigate} className={navItem(pathname === "/")}>
          <LayoutDashboard size={18} /> Dashboard
        </Link>

        <div className="mt-5 mb-1 flex items-center justify-between px-3">
          <span className="text-xs font-semibold text-muted">Goals</span>
          <button
            type="button"
            onClick={() => setNewOpen(true)}
            aria-label="New goal"
            className="rounded-lg p-1 text-muted hover:bg-surface-2 hover:text-ink"
          >
            <Plus size={18} />
          </button>
        </div>

        {ready && !goals.length && <p className="px-3 text-sm text-muted">No goals yet.</p>}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={({ active, over }) => over && reorderGoals(String(active.id), String(over.id))}
        >
          <SortableContext items={goals.map((g) => g.id)} strategy={verticalListSortingStrategy}>
            {goals.map((g) => {
              const pct = percent(goalProgress(g));
              return (
                <Sortable key={g.id} id={g.id} className="group/goal relative">
                  {(handle) => (
                    <div className="flex items-center">
                      <Link
                        href={`/goal?id=${encodeURIComponent(g.id)}`}
                        onClick={onNavigate}
                        className={`${navItem(pathname === "/goal" && activeId === g.id)} min-w-0 flex-1`}
                      >
                        <ProgressRing pct={pct} />
                        <span className="min-w-0 flex-1 truncate">{g.title || "(untitled)"}</span>
                        <span className="text-xs font-medium text-muted">{pct}%</span>
                      </Link>
                      <span className="opacity-40 group-hover/goal:opacity-100">
                        <DragHandle label={g.title} {...handle} />
                      </span>
                    </div>
                  )}
                </Sortable>
              );
            })}
          </SortableContext>
        </DndContext>

        <button type="button" onClick={() => setNewOpen(true)} className={`${navItem(false)} text-muted`}>
          <Plus size={18} /> New goal
        </button>
      </nav>

      <div className="grid grid-cols-2 gap-2 border-t border-line p-4">
        <Button size="sm" className="justify-center" onClick={() => fileRef.current?.click()}>
          <Upload size={16} /> Import
        </Button>
        <Button size="sm" className="justify-center" onClick={() => downloadJson(goals)} disabled={!goals.length}>
          <Download size={16} /> Export
        </Button>
        <p className="col-span-2 text-xs text-muted">
          Saved in this browser. The file works with the Snowball CLI.
        </p>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImport(f);
            e.target.value = "";
          }}
        />
      </div>

      <NewGoalDialog open={newOpen} onClose={() => setNewOpen(false)} onCreated={onNavigate} />
    </div>
  );
}

function ProgressRing({ pct }: { pct: number }) {
  const c = 2 * Math.PI * 8;
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="10" cy="10" r="8" fill="none" stroke="var(--line)" strokeWidth="3" />
      <circle
        cx="10"
        cy="10"
        r="8"
        fill="none"
        stroke={pct === 100 ? "var(--done)" : "var(--brand)"}
        strokeWidth="3"
        strokeDasharray={c}
        strokeDashoffset={c - (c * pct) / 100}
        strokeLinecap="round"
      />
    </svg>
  );
}
