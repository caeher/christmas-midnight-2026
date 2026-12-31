"use client";
import dynamic from "next/dynamic";
import { useCallback, useState, useEffect, useRef } from "react";
import {
  Rocket,
  LocateFixed,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  MapPin,
  Maximize,
  Minimize,
  Hand,
  RotateCcw,
  Check,
  Star,
  Pencil,
  PartyPopper as FireworkIcon,
} from "lucide-react";
import {
  catalog,
  cleanName,
  place,
  preview,
  targetMs,
  validate,
  type Input,
  type PublicFirework,
} from "@/lib/fireworks";
import { elapsed, schedule, type View, type Show } from "@/lib/show";
import BurstPreview from "./BurstPreview";
import { toggle } from "@/lib/sfx";
const Scene = dynamic(() => import("@/scene/Scene"), { ssr: false });
function Brand() {
  return (
    <div className="brand flex items-center">
      <svg
        viewBox="0 0 48 48"
        width="46"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        aria-hidden
      >
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} transform={"rotate(" + i * 30 + " 24 24)"}>
            <path d={i % 2 ? "M24 17V11" : "M24 16V6"} />
            <circle cx="24" cy={i % 2 ? 7 : 2} r=".6" />
          </g>
        ))}
        <path fill="currentColor" d="M24 20l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" />
      </svg>
      <div>
        <h1>
          Año Nuevo <span>2027</span>
        </h1>
        <p>El Salvador</p>
      </div>
    </div>
  );
}
function Countdown({ seconds }: { seconds?: number }) {
  const parts = [86400, 3600, 60, 1];
  return (
    <div className="clock glass" role="timer">
      {seconds === 0 ? (
        <strong>¡Feliz Año Nuevo 2027!</strong>
      ) : (
        parts.map((unit, i) => (
          <div key={unit}>
            <span>
              {seconds === undefined
                ? "--"
                : String(
                    Math.floor(seconds / unit) % [100, 24, 60, 60][i],
                  ).padStart(2, "0")}
            </span>
            <small>{["Días", "Horas", "Min", "Seg"][i]}</small>
          </div>
        ))
      )}
    </div>
  );
}
function EditNameModal({
  currentName,
  close,
  save,
}: {
  currentName: string;
  close: () => void;
  save: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState(currentName);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current && !busy) close();
      }}
      aria-labelledby="edit-modal-title"
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const checked = cleanName(name);
          if (!checked) {
            setError("Escribe un nombre de 1 a 28 caracteres.");
            return;
          }
          setBusy(true);
          setError("");
          try {
            await save(checked);
          } catch (err) {
            setBusy(false);
            setError(
              err instanceof Error ? err.message : "Inténtalo de nuevo.",
            );
          }
        }}
      >
        <button
          type="button"
          className="dismiss"
          onClick={close}
          aria-label="Cerrar"
        >
          <X />
        </button>
        <h2 id="edit-modal-title">Editar nombre</h2>
        <label htmlFor="edit-name">Nuevo nombre</label>
        <input
          id="edit-name"
          autoFocus
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Escribe tu nombre"
          autoComplete="given-name"
          maxLength={56}
        />
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary w-full">
          <Check />
          {busy ? "Guardando…" : "Guardar nombre"}
        </button>
      </form>
    </dialog>
  );
}
function Modal({
  close,
  submit,
  demo,
}: {
  close: () => void;
  submit: (input: Input) => Promise<void>;
  demo: boolean;
}) {
  const [name, setName] = useState(""),
    [s, setSelection] = useState(0);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current && !busy) close();
      }}
      aria-labelledby="modal-title"
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const input = validate({
            name,
            fireworkId: catalog[s].id,
          });
          if (!input) {
            setError("Escribe un nombre de 1 a 28 caracteres.");
            return;
          }
          setBusy(true);
          setError("");
          try {
            await submit(input);
          } catch (e) {
            setBusy(false);
            setError(e instanceof Error ? e.message : "Inténtalo de nuevo.");
          }
        }}
      >
        <button
          type="button"
          className="dismiss"
          onClick={close}
          aria-label="Cerrar"
        >
          <X />
        </button>
        <h2 id="modal-title">Elige tu fuego artificial</h2>
        <label htmlFor="name">Tu nombre</label>
        <input
          id="name"
          autoFocus
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Escribe tu nombre"
          autoComplete="given-name"
          maxLength={56}
        />
        <fieldset>
          <legend>
            {demo ? "Prueba local · " : ""}
            {catalog[s].label} <span>· {catalog[s].size.toUpperCase()}</span>
          </legend>
          <p className="description" aria-live="polite">
            {catalog[s].description}
          </p>
          <div className="choices grid">
            {catalog.map((p, i) => (
              <button
                type="button"
                key={p.id}
                aria-pressed={s === i}
                onClick={() => setSelection(i)}
                title={p.description}
              >
                <BurstPreview index={i} />
                <span>{p.label}</span>
                <small>{p.size.toUpperCase()}</small>
              </button>
            ))}
          </div>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary w-full">
          <Rocket />
          {busy ? "Guardando…" : "Lanzar a la medianoche"}
        </button>
      </form>
    </dialog>
  );
}
export default function Home() {
  const [fireworks, setFireworks] = useState<PublicFirework[]>([]),
    [mine, setMine] = useState<PublicFirework>();
  const [modal, setModal] = useState(false),
    [editModal, setEditModal] = useState(false),
    [demo, setDemo] = useState(false);
  const [sound, setSound] = useState(false),
    [full, setFull] = useState(false);
  const [view, setView] = useState<View>({ mode: "Plaza" });
  const [show, setShow] = useState<Show | null>(null),
    [finale, setFinale] = useState(false);
  const [ready, setReady] = useState(false),
    [loaded, setLoaded] = useState(false),
    [pending, setPending] = useState<number | null>(null);
  const [seconds, setSeconds] = useState<number>();
  const [midnightPassed, setMidnightPassed] = useState(false);
  const [message, notify] = useState("");
  const clockOffsetRef = useRef(0);
  const clockSyncedRef = useRef(false);
  const midnightFiredRef = useRef(false);
  const onReady = useCallback(() => setReady(true), []);
  const triggerLocal = useCallback(() => setPending(0), []);

  // Synchronized server clock so every visitor sees the exact same 00:00 show simultaneously
  useEffect(() => {
    let alive = true;
    async function sync() {
      const a = performance.now();
      try {
        const res = await fetch("/api/time", { cache: "no-store" });
        const { nowMs } = await res.json();
        if (alive && Number.isFinite(nowMs)) {
          clockOffsetRef.current = nowMs - (a + performance.now()) / 2;
          clockSyncedRef.current = true;
        }
      } catch {}
    }
    sync();
    const refresh = setInterval(sync, 25000);
    document.addEventListener("visibilitychange", sync);
    return () => {
      alive = false;
      clearInterval(refresh);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      if (!clockSyncedRef.current) return;
      const serverNow = performance.now() + clockOffsetRef.current;
      const diff = targetMs - serverNow;
      setSeconds(Math.max(0, Math.ceil(diff / 1000)));
      if (diff <= 0) {
        setMidnightPassed(true);
        if (!midnightFiredRef.current && ready && loaded && !demo) {
          midnightFiredRef.current = true;
          const start = targetMs - clockOffsetRef.current;
          // Read the final pre-midnight roster, including signups since the last poll.
          const join = (roster: PublicFirework[]) => {
            const s = schedule(roster.length ? roster : preview(15), start);
            if (elapsed(s) >= s.end) return;
            setModal(false);
            setEditModal(false);
            setFinale(elapsed(s) >= s.logo);
            setShow(s);
            setView({ mode: "Show" });
          };
          fetch("/api/fireworks", { cache: "no-store" })
            .then(async (res) => {
              if (!res.ok) throw Error();
              const data = await res.json();
              join(data.fireworks.slice(0, data.liveCount));
            })
            .catch(() => {
              midnightFiredRef.current = false;
            });
        }
      }
    }, 100);
    return () => clearInterval(timer);
  }, [ready, loaded, demo]);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.has("demo")) {
      const n = Math.min(
        500,
        Math.max(0, Math.floor(Number(q.get("demo")) || 0)),
      );
      setDemo(true);
      setFireworks(preview(n));
      setLoaded(true);
      return;
    }
    let active = true;
    async function poll() {
      try {
        const res = await fetch("/api/fireworks", { cache: "no-store" });
        if (!res.ok) throw Error();
        const data = await res.json();
        if (active) {
          setFireworks((prev) =>
            prev.length === data.totalCount &&
            prev.every(
              (g, i) =>
                g.id === data.fireworks[i]?.id &&
                g.name === data.fireworks[i]?.name,
            )
              ? prev
              : data.fireworks,
          );
          setMine((last) =>
            last?.id === data.myFirework?.id &&
            last?.name === data.myFirework?.name
              ? last
              : (data.myFirework ?? undefined),
          );
        }
      } catch {
        if (active)
          notify(
            "No se pudieron actualizar los fuegos artificiales. Volveremos a intentar.",
          );
      } finally {
        if (active) setLoaded(true);
      }
    }
    poll();
    const id = setInterval(poll, 8000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    function change() {
      setFull(!!document.fullscreenElement);
    }
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  useEffect(() => {
    if (message) {
      const id = setTimeout(() => notify(""), 3800);
      return () => clearTimeout(id);
    }
  }, [message]);
  useEffect(() => {
    if (
      demo &&
      ready &&
      loaded &&
      new URLSearchParams(location.search).get("autoplay") === "1"
    ) {
      const id = setTimeout(triggerLocal, 3500);
      return () => clearTimeout(id);
    }
  }, [demo, ready, loaded, triggerLocal]);

  useEffect(() => {
    if (!ready || !loaded || pending === null) return;
    const offsetMs = pending;
    setPending(null);
    setModal(false);
    setEditModal(false);
    const list = fireworks.length ? fireworks : preview(15);
    const s = schedule(list, performance.now() - offsetMs);
    setFinale(offsetMs >= s.logo * 1000);
    setShow(s);
    setView({ mode: "Show" });
  }, [pending, ready, loaded, fireworks]);

  const stop = useCallback(() => {
    setView({ mode: "Plaza" });
    setShow(null);
    setFinale(false);
  }, []);

  useEffect(() => {
    if (!show) return;
    const nowElapsedMs = performance.now() - show.start;
    const toLogo = Math.max(0, show.logo * 1000 - nowElapsedMs);
    const toEnd = Math.max(0, show.end * 1000 - nowElapsedMs);
    const logo = setTimeout(() => setFinale(true), toLogo);
    const finish = setTimeout(stop, toEnd);
    return () => {
      clearTimeout(logo);
      clearTimeout(finish);
    };
  }, [show, stop]);

  useEffect(() => {
    window.__triggerMidnightShow = triggerLocal;
    window.__getShowState = () => {
      const t = show ? elapsed(show) : 0;
      return {
        ready: ready && loaded,
        playing: !!show,
        phase: !show
          ? "idle"
          : t >= show.logo
            ? "finale"
            : t >= show.launch
              ? "rocket"
              : "waves",
        elapsed: t,
        total: show?.fireworks.length ?? fireworks.length,
        launched: show?.times.filter((v) => v <= t).length ?? 0,
        opened: show?.times.filter((v) => v <= t).length ?? 0,
        duration: show?.end ?? 0,
        demo,
      };
    };
    return () => {
      delete window.__triggerMidnightShow;
      delete window.__getShowState;
    };
  }, [ready, loaded, triggerLocal, show, fireworks, demo]);

  function focus(g: PublicFirework) {
    setView({ mode: "Mi fuego", focus: g });
  }
  function mineClick() {
    if (mine) focus(mine);
    else setModal(true);
  }
  async function submit(input: Input) {
    let firework: PublicFirework;
    if (demo)
      firework = {
        ...input,
        id: "local",
        ...place(fireworks, input.fireworkId),
      };
    else {
      const res = await fetch("/api/fireworks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }).catch(() => null);
      if (!res) throw Error("Revisa tu conexión y vuelve a intentarlo.");
      const body = await res.json();
      if (!res.ok && !body.myFirework) throw Error(body.error);
      firework = body.firework ?? body.myFirework;
      if (body.error) notify(body.error);
    }
    setMine(firework);
    setFireworks((prev) =>
      prev.some((g) => g.id === firework.id) ? prev : [...prev, firework],
    );
    setModal(false);
    focus(firework);
  }
  async function saveName(name: string) {
    if (!mine) return;
    let updated: PublicFirework;
    if (demo) {
      updated = { ...mine, name };
    } else {
      const res = await fetch("/api/fireworks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      }).catch(() => null);
      if (!res) throw Error("Revisa tu conexión y vuelve a intentarlo.");
      const body = await res.json();
      if (!res.ok)
        throw Error(body.error || "No se pudo actualizar el nombre.");
      updated = body.firework;
    }
    setMine(updated);
    setFireworks((prev) =>
      prev.map((g) => (g.id === updated.id ? updated : g)),
    );
    setEditModal(false);
    notify("Nombre actualizado.");
    focus(updated);
  }
  const shown = show?.fireworks ?? fireworks;
  return (
    <main id="plaza" className={show ? "playing" : undefined}>
      <Scene
        entries={shown}
        mine={mine}
        view={view}
        show={show}
        ready={onReady}
        select={focus}
      />
      <div className="shade" />
      {!ready && (
        <div className="loading">
          <FireworkIcon />
          Encendiendo la plaza…
        </div>
      )}
      <header>
        <Brand />
        <Countdown seconds={seconds} />
        <div className="status flex items-center">
          <div className="counter glass">
            <Rocket />
            <span>
              {shown.length}{" "}
              <span>
                {shown.length === 1
                  ? "fuego artificial"
                  : "fuegos artificiales"}
              </span>
            </span>
          </div>
          <button
            className="glass round"
            aria-pressed={sound}
            aria-label={sound ? "Silenciar" : "Activar sonido"}
            onClick={() =>
              toggle()
                .then(setSound)
                .catch(() => notify("Audio no disponible."))
            }
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
        </div>
      </header>
      {message && (
        <div className="notice glass" role="status">
          {message}
        </div>
      )}
      {!show ? (
        <>
          <footer>
            <div className="actions flex items-center justify-center">
              <button className="primary" onClick={mineClick}>
                {mine ? <FireworkIcon /> : <Rocket />}
                {mine ? "Ver mi fuego artificial" : "Elige tu fuego artificial"}
              </button>
              {mine && (
                <button
                  className="secondary glass"
                  onClick={() => setEditModal(true)}
                >
                  <Pencil />
                  Editar nombre
                </button>
              )}
              {(demo || midnightPassed) && (
                <button className="secondary glass" onClick={triggerLocal}>
                  <Sparkles />
                  Ver show de nuevo
                </button>
              )}
            </div>
            <nav className="glass flex items-center" aria-label="Cámara">
              {(["Plaza", "Mi fuego", "Cielo"] as const).map((mode, i) => {
                const Icon = [MapPin, LocateFixed, Star][i];
                return (
                  <button
                    aria-pressed={view.mode === mode}
                    key={mode}
                    onClick={() =>
                      mode === "Mi fuego" ? mineClick() : setView({ mode })
                    }
                  >
                    <Icon />
                    {mode}
                  </button>
                );
              })}
            </nav>
          </footer>
          <aside>
            <Hand /> Arrastra para explorar
          </aside>
        </>
      ) : finale ? (
        <section className="final">
          <h2>¡Feliz Año Nuevo 2027!</h2>
          {(demo || midnightPassed) && (
            <button className="secondary glass" onClick={triggerLocal}>
              <RotateCcw />
              Ver show de nuevo
            </button>
          )}
        </section>
      ) : (
        <button className="end glass" onClick={stop}>
          <X />
          Salir del show
        </button>
      )}
      <button
        className="fullscreen round glass"
        aria-label={full ? "Salir de pantalla completa" : "Pantalla completa"}
        onClick={async () => {
          try {
            if (full) await document.exitFullscreen();
            else await document.documentElement.requestFullscreen();
          } catch {
            notify("Pantalla completa no disponible.");
          }
        }}
      >
        {full ? <Minimize /> : <Maximize />}
      </button>
      {modal && (
        <Modal close={() => setModal(false)} submit={submit} demo={demo} />
      )}
      {editModal && mine && (
        <EditNameModal
          currentName={mine.name}
          close={() => setEditModal(false)}
          save={saveName}
        />
      )}
    </main>
  );
}
