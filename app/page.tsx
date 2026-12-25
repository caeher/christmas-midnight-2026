"use client";
import dynamic from "next/dynamic";
import { useCallback, useState, useEffect, useRef } from "react";
import {
  Gift,
  TreePine,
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
  Orbit,
  Sun,
  Flower,
  PartyPopper as FireworkIcon,
} from "lucide-react";
import {
  designs,
  fireworks,
  place,
  preview,
  sizes,
  targetMs,
  validate,
  type Input,
  type PublicGift,
} from "@/lib/gifts";
import { elapsed, schedule, type View, type Show } from "@/lib/show";
import { toggle } from "@/lib/sfx";
const Scene = dynamic(() => import("@/scene/Scene"), { ssr: false });
function Brand() {
  return (
    <div className="brand flex items-center">
      <svg
        viewBox="0 0 50 60"
        width="46"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        aria-hidden
      >
        <path
          d="M25 1l1.6 5.3L32 8l-5.4 1.6L25 15l-1.6-5.4L18 8l5.4-1.7Z"
          fill="currentColor"
          stroke="none"
        />
        <path d="M24 15 12 29q7 0 10-2M26 15l12 14q-7 0-10-2M17 30 7 40q11 0 17-4M33 30l10 10q-11 0-14-3M12 41 3 52q13 0 22-5 9 5 22 5L37 41M25 48v10" />
        <path d="M8 19v6M5 22h6m30-8v7m-3.5-3.5h7" />
        <circle cx="25" cy="31" r="1" fill="currentColor" />
      </svg>
      <div>
        <h1>
          Navidad <span>2026</span>
        </h1>
        <p>
          Ai Labs <b>✦</b> El Salvador
        </p>
      </div>
    </div>
  );
}
function Countdown({ cross }: { cross: () => void }) {
  const [seconds, setSeconds] = useState<number>();
  useEffect(() => {
    let offset = 0,
      previous = Infinity,
      synced = false,
      alive = true,
      fired = false;
    function tick() {
      if (!synced) return;
      const diff = targetMs - Date.now() - offset;
      setSeconds(Math.max(0, Math.ceil(diff / 1000)));
      if (!fired && previous !== Infinity && previous > 0 && diff <= 0) {
        fired = true;
        cross();
      }
      previous = diff;
    }
    async function sync() {
      const a = Date.now();
      try {
        const res = await fetch("/api/time", { cache: "no-store" });
        const { nowMs } = await res.json();
        if (alive && Number.isFinite(nowMs)) {
          offset = nowMs - (a + Date.now()) / 2;
          synced = true;
          tick();
        }
      } catch {}
    }
    sync();
    const refresh = setInterval(sync, 30000),
      timer = setInterval(tick, 150);
    return () => {
      alive = false;
      clearInterval(refresh);
      clearInterval(timer);
    };
  }, [cross]);
  const parts = [86400, 3600, 60, 1];
  return (
    <div className="clock glass" role="timer">
      {seconds === 0 ? (
        <strong>¡Feliz Navidad 2026!</strong>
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
    [s, setSize] = useState(2),
    [d, setDesign] = useState(0);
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
            size: sizes[s],
            designId: designs[d].id,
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
        <h2 id="modal-title">
          {demo ? "Regalo de prueba" : "Agrega tu regalo"}
        </h2>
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
          <legend>Tamaño y fuego artificial</legend>
          <div className="choices grid grid-cols-5">
            {fireworks.map((p, i) => {
              const Icon = [Star, Flower, FireworkIcon, Orbit, Sun][i];
              const dim = Object.values(p.fits_gift_box_m)
                .map((x) => Math.round(x * 100))
                .join(" × ");
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={s === i}
                  onClick={() => setSize(i)}
                >
                  <Icon />
                  <b>{p.size.toUpperCase()}</b>
                  <small>{dim} cm</small>
                  <span>{p.label}</span>
                  <small>{p.name}</small>
                </button>
              );
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend>
            Envoltura <span>· {designs[d].label}</span>
          </legend>
          <div className="swatches grid grid-cols-5">
            {designs.map((a, i) => (
              <button
                type="button"
                title={a.label}
                key={a.id}
                aria-pressed={d === i}
                onClick={() => setDesign(i)}
              >
                <span
                  style={{
                    backgroundImage: "url(/assets/" + a.albedo + ")",
                    borderColor: a.accent_color,
                  }}
                >
                  {d === i && <Check />}
                </span>
                {a.label}
              </button>
            ))}
          </div>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary w-full">
          <Gift />
          {busy ? "Colocando regalo…" : "Colocar bajo el árbol"}
        </button>
      </form>
    </dialog>
  );
}
export default function Home() {
  const [gifts, setGifts] = useState<PublicGift[]>([]),
    [mine, setMine] = useState<PublicGift>();
  const [modal, setModal] = useState(false),
    [demo, setDemo] = useState(false);
  const [sound, setSound] = useState(false),
    [full, setFull] = useState(false);
  const [view, setView] = useState<View>({ mode: "Plaza" });
  const [show, setShow] = useState<Show | null>(null),
    [finale, setFinale] = useState(false);
  const [ready, setReady] = useState(false),
    [loaded, setLoaded] = useState(false),
    [pending, setPending] = useState(false);
  const [message, notify] = useState("");
  const onReady = useCallback(() => setReady(true), []);
  const trigger = useCallback(() => setPending(true), []);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.has("demo")) {
      const n = Math.min(
        500,
        Math.max(0, Math.floor(Number(q.get("demo")) || 0)),
      );
      setDemo(true);
      setGifts(preview(n));
      setLoaded(true);
      return;
    }
    let active = true;
    async function poll() {
      try {
        const res = await fetch("/api/gifts", { cache: "no-store" });
        if (!res.ok) throw Error();
        const data = await res.json();
        if (active) {
          setGifts((prev) =>
            prev.length === data.totalCount &&
            prev.at(-1)?.id === data.gifts.at(-1)?.id
              ? prev
              : data.gifts,
          );
          setMine((last) =>
            last?.id === data.myGift?.id ? last : (data.myGift ?? undefined),
          );
        }
      } catch {
        if (active)
          notify(
            "No se pudieron actualizar los regalos. Volveremos a intentar.",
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
      ready &&
      loaded &&
      new URLSearchParams(location.search).get("autoplay") === "1"
    ) {
      const id = setTimeout(trigger, 3500);
      return () => clearTimeout(id);
    }
  }, [ready, loaded, trigger]);
  useEffect(() => {
    if (!ready || !loaded || !pending) return;
    setPending(false);
    setModal(false);
    setFinale(false);
    setShow(schedule(gifts.length ? gifts : preview(15), performance.now()));
    setView({ mode: "Show" });
  }, [pending, ready, loaded, gifts]);
  const stop = useCallback(() => {
    setView({ mode: "Plaza" });
    setShow(null);
    setFinale(false);
  }, []);
  useEffect(() => {
    if (!show) return;
    const logo = setTimeout(() => setFinale(true), show.logo * 1000);
    const finish = setTimeout(stop, show.end * 1000);
    return () => {
      clearTimeout(logo);
      clearTimeout(finish);
    };
  }, [show, stop]);
  useEffect(() => {
    window.__triggerMidnightShow = trigger;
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
        total: show?.gifts.length ?? gifts.length,
        opened: show?.times.filter((v) => v <= t).length ?? 0,
        duration: show?.end ?? 0,
        demo,
      };
    };
    return () => {
      delete window.__triggerMidnightShow;
      delete window.__getShowState;
    };
  }, [ready, loaded, trigger, show, gifts, demo]);
  function focus(g: PublicGift) {
    setView({ mode: "Mi regalo", focus: g });
  }
  function mineClick() {
    if (mine) focus(mine);
    else setModal(true);
  }
  async function submit(input: Input) {
    let gift: PublicGift;
    if (demo) gift = { ...input, id: "local", ...place(gifts, input.size) };
    else {
      const res = await fetch("/api/gifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }).catch(() => null);
      if (!res) throw Error("Revisa tu conexión y vuelve a intentarlo.");
      const body = await res.json();
      if (!res.ok && !body.myGift) throw Error(body.error);
      gift = body.gift ?? body.myGift;
      if (body.error) notify(body.error);
    }
    setMine(gift);
    setGifts((prev) =>
      prev.some((g) => g.id === gift.id) ? prev : [...prev, gift],
    );
    setModal(false);
    focus(gift);
  }
  const shown = show?.gifts ?? gifts;
  return (
    <main id="plaza">
      <Scene
        gifts={shown}
        mine={mine}
        view={view}
        show={show}
        ready={onReady}
        select={focus}
      />
      <div className="shade" />
      {!ready && (
        <div className="loading">
          <TreePine />
          Encendiendo la plaza…
        </div>
      )}
      <header>
        <Brand />
        <Countdown cross={trigger} />
        <div className="status flex items-center">
          <div className="counter glass">
            <Gift />
            <span>
              {shown.length}{" "}
              <span>
                {shown.length === 1 ? "regalo" : "regalos"} bajo el árbol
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
                {mine ? <TreePine /> : <Gift />}
                {mine ? "Ver mi regalo" : "Agregar mi regalo"}
              </button>
              <button className="secondary glass" onClick={trigger}>
                <Sparkles />
                Probar Show
              </button>
            </div>
            <nav className="glass flex items-center" aria-label="Cámara">
              {(["Plaza", "Mi regalo", "Cielo"] as const).map((mode, i) => {
                const Icon = [MapPin, Gift, Star][i];
                return (
                  <button
                    aria-pressed={view.mode === mode}
                    key={mode}
                    onClick={() =>
                      mode === "Mi regalo" ? mineClick() : setView({ mode })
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
          <h2>¡Feliz Navidad 2026! · Ai Labs</h2>
          <button className="secondary glass" onClick={trigger}>
            <RotateCcw />
            Repetir show
          </button>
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
    </main>
  );
}
