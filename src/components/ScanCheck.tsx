"use client";
// 仕様: docs/spec/isbn-lookup.md#実現内容（What）（所有確認）, docs/spec/design.md（所有確認の結果表示・下部タブバーと上部ツールバーのボタン）, docs/spec/offline.md（接続できない場合の判定）
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  checkIsbnAction,
  registerScannedAction,
  type CheckState,
} from "@/lib/actions";
import type { BookInfo } from "@/lib/lookup";
import { STATUS_ICON, STATUS_LABEL, type Status } from "@/lib/status";
import type { Book } from "@/lib/books";
import { coverPath, findByIsbnIn, formatSavedAt, readSnapshot, saveForOffline } from "@/lib/offline";
import { BarcodeScanner } from "./BarcodeScanner";
import { Cover } from "./Cover";

type Ui =
  | null
  | { kind: "loading"; isbn: string }
  | { kind: "check"; state: Exclude<CheckState, { status: "invalid" }> }
  | { kind: "busy" }
  | { kind: "done"; id: number; title: string; owned: boolean; already: boolean }
  | { kind: "register-failed" }
  // 端末に保存した蔵書データでの判定。savedAt が無ければ、データが保存されていない
  | { kind: "local"; isbn: string; reason: "offline" | "slow"; savedAt?: string; book?: Book };

// 仕様: docs/spec/offline.md#実現内容（What）（5秒以内に応答が無ければ、保存データの結果を先に表示する）
const SLOW_MS = 5000;

export function ScanCheck({ variant, offline = false }: { variant: "tab" | "toolbar"; offline?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={variant === "tab" ? "nav-scan" : "btn btn-primary"}
        onClick={() => setOpen(true)}
        aria-label="所有確認（バーコードを読み取る）"
      >
        <span className={variant === "tab" ? "nav-scan-icon" : "toolbar-scan-icon"} aria-hidden="true">
          ▥
        </span>
        所有確認
      </button>
      {/* ナビゲーションの外（body 直下）に描き、ナビ用の CSS や重なり順の影響を受けないようにする */}
      {open && createPortal(<ScanOverlay offline={offline} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function ScanOverlay({ offline, onClose }: { offline: boolean; onClose: () => void }) {
  const [ui, setUi] = useState<Ui>(null);
  // 新しい読み取りが始まったら、前の結果の応答は捨てる
  const seq = useRef(0);
  // サーバーの結果を表示した読み取りの番号（遅れて読み終わった保存データで上書きしないため）
  const answered = useRef(0);

  async function showLocal(mine: number, isbn: string, reason: "offline" | "slow") {
    const snapshot = await readSnapshot();
    if (mine !== seq.current || answered.current === mine) return;
    setUi({ kind: "local", isbn, reason, savedAt: snapshot?.savedAt, book: snapshot ? findByIsbnIn(snapshot, isbn) : undefined });
  }

  async function onDetect(isbn: string) {
    const mine = ++seq.current;
    setUi({ kind: "loading", isbn });
    if (offline) return showLocal(mine, isbn, "offline");
    const timer = setTimeout(() => void showLocal(mine, isbn, "slow"), SLOW_MS);
    try {
      const state = await checkIsbnAction(isbn);
      if (mine !== seq.current || state.status === "invalid") return;
      answered.current = mine;
      setUi({ kind: "check", state });
    } catch {
      await showLocal(mine, isbn, "offline");
    } finally {
      clearTimeout(timer);
    }
  }

  async function register(isbn: string, owned: boolean, info: BookInfo | null) {
    const mine = ++seq.current;
    setUi({ kind: "busy" });
    try {
      const r = await registerScannedAction(isbn, owned, info);
      if (mine !== seq.current || r.status === "invalid") return;
      setUi({ kind: "done", id: r.id, title: r.title, owned, already: r.status === "duplicate" });
      void saveForOffline().catch(() => {});
    } catch {
      // 仕様: docs/spec/offline.md#受入基準 9
      if (mine === seq.current) setUi({ kind: "register-failed" });
    }
  }

  return (
    <BarcodeScanner continuous onDetect={onDetect} onClose={onClose}>
      <div role="status" aria-live="polite">
        <ResultPanel ui={ui} offline={offline} register={register} onNavigate={onClose} />
      </div>
    </BarcodeScanner>
  );
}

type PanelProps = {
  ui: Ui;
  offline: boolean;
  register: (isbn: string, owned: boolean, info: BookInfo | null) => void;
  onNavigate: () => void;
};

function ResultPanel({ ui, offline, register, onNavigate }: PanelProps) {
  if (!ui) return <div className="scan-result result-wait">本の裏表紙のバーコード（978 または 979 で始まる段）を枠に合わせてください</div>;
  if (ui.kind === "loading") return <div className="scan-result result-wait">確認中…（{ui.isbn}）</div>;
  if (ui.kind === "busy") return <div className="scan-result result-wait">登録中…</div>;

  if (ui.kind === "done") {
    return (
      <div className="scan-result result-registered">
        <p className="result-head">
          <span aria-hidden="true">✓ </span>
          {ui.already ? "すでに登録されています" : "登録しました"}
        </p>
        <p>
          <Link href={`/books/${ui.id}`} onClick={onNavigate}>
            {ui.title}
          </Link>
        </p>
        {!ui.already && <p className="small">{ui.owned ? "読みたい・所有あり" : "読みたい・未所有"}</p>}
      </div>
    );
  }

  if (ui.kind === "register-failed") {
    return <div className="scan-result result-wait">⚠ 登録できませんでした。接続を確認してください。</div>;
  }
  if (ui.kind === "local") return <LocalResult ui={ui} offline={offline} onNavigate={onNavigate} />;

  const s = ui.state;
  if (s.status === "registered") {
    return <Registered book={s.book} href={`/books/${s.book.id}`} onNavigate={onNavigate} />;
  }

  const isbn = s.isbn;
  const info = s.status === "unregistered" ? s.info : null;
  const head = s.status === "unregistered" ? "未登録" : s.status === "no-info" ? "未登録（書誌情報なし）" : "書誌情報を取得できませんでした";
  return (
    <div className="scan-result result-new">
      <p className="result-head">
        <span aria-hidden="true">＋ </span>
        {head}
      </p>
      <div className="result-body">
        {info && (
          <div className="result-cover">
            <Cover book={{ title: info.title, coverUrl: info.coverUrl, status: "want" }} />
          </div>
        )}
        <div>
          {info ? (
            <>
              <p className="result-title">{info.title}</p>
              {info.authors.length > 0 && <p className="small">{info.authors.join("、")}</p>}
              <p className="small">取得元: {s.status === "unregistered" ? s.source : ""}</p>
            </>
          ) : (
            <p className="small">ISBN: {isbn}</p>
          )}
        </div>
      </div>
      <div className="row result-actions">
        <button type="button" className="btn btn-primary" onClick={() => register(isbn, false, info)}>
          読みたい・未所有で登録
        </button>
        <button type="button" className="btn" onClick={() => register(isbn, true, info)}>
          所有ありで登録
        </button>
      </div>
    </div>
  );
}

type RegisteredBook = Extract<CheckState, { status: "registered" }>["book"];

function Registered(props: { book: RegisteredBook; href: string; onNavigate: () => void; note?: string }) {
  const b = props.book;
  return (
    <div className={`scan-result ${b.owned ? "result-owned" : "result-registered"}`}>
      <p className="result-head">
        <span aria-hidden="true">{b.owned ? "✓ " : "◐ "}</span>
        {b.owned ? "所有しています" : "登録済み・未所有"}
      </p>
      <div className="result-body">
        <div className="result-cover">
          <Cover book={{ title: b.title, coverUrl: b.coverUrl, status: b.readingStatus }} />
        </div>
        <div>
          <p className="result-title">
            <Link href={props.href} onClick={props.onNavigate}>
              {b.title}
            </Link>
          </p>
          <p className="small">
            読書ステータス: <StatusText status={b.readingStatus} />
          </p>
          {props.note && <p className="small">{props.note}</p>}
        </div>
      </div>
    </div>
  );
}

// 仕様: docs/spec/offline.md#受入基準 5,6,8
function LocalResult({ ui, offline, onNavigate }: { ui: Extract<Ui, { kind: "local" }>; offline: boolean; onNavigate: () => void }) {
  if (!ui.savedAt) {
    return (
      <div className="scan-result result-wait">
        ⚠ 蔵書データが端末に保存されていないため、判定できません（ISBN: {ui.isbn}）
      </div>
    );
  }
  const cause = ui.reason === "offline" ? "接続できない" : "応答が遅い";
  const note = `${cause}ため、端末の保存データ（${formatSavedAt(ui.savedAt)} 時点）で判定しました`;
  const b = ui.book;
  if (b) {
    return (
      <Registered
        book={{ id: b.id, title: b.title, coverUrl: coverPath(b), readingStatus: b.status, owned: b.owned }}
        href={offline ? `#${b.id}` : `/books/${b.id}`}
        onNavigate={onNavigate}
        note={note}
      />
    );
  }
  return (
    <div className="scan-result result-new">
      <p className="result-head">
        <span aria-hidden="true">＋ </span>未登録
      </p>
      <p className="small">ISBN: {ui.isbn}</p>
      <p className="small">{note}</p>
    </div>
  );
}

function StatusText({ status }: { status: Status }) {
  return (
    <>
      <span aria-hidden="true">{STATUS_ICON[status]} </span>
      {STATUS_LABEL[status]}
    </>
  );
}
