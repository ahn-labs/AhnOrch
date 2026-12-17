import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  RefreshCw,
  RotateCw,
  X,
} from 'lucide-react';
import type { ConcertsSnapshot } from '../types.ts';

const GITHUB_OWNER = 'ahn-labs';
const GITHUB_REPO = 'AhnOrch';
const WORKFLOW_FILE = 'update-concerts.yml';
const PAT_STORAGE_KEY = 'ahnorch:gh-pat:v1';

interface WorkflowRunSummary {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  html_url: string;
  created_at: string;
}

interface UpdateModalProps {
  open: boolean;
  onClose: () => void;
  snapshot: ConcertsSnapshot;
  onSnapshotUpdated: (next: ConcertsSnapshot) => void;
  onUpdatingChange: (updating: boolean) => void;
}

function formatIsoKst(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function getRunBadge(run: WorkflowRunSummary): { label: string; cls: string } {
  if (run.status !== 'completed') {
    return {
      label: run.status === 'in_progress' ? '실행 중' : '대기 중',
      cls: 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200',
    };
  }
  if (run.conclusion === 'success') {
    return {
      label: '성공',
      cls: 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200',
    };
  }
  return {
    label: run.conclusion ?? '실패',
    cls: 'border-red-300 bg-red-50 text-red-700 dark:border-red-400/40 dark:bg-red-500/15 dark:text-red-200',
  };
}

export function UpdateModal({
  open,
  onClose,
  snapshot,
  onSnapshotUpdated,
  onUpdatingChange,
}: UpdateModalProps) {
  const [runs, setRuns] = useState<WorkflowRunSummary[]>([]);
  const [loadingRuns, setLoadingRuns] = useState(false);
  const [localRunning, setLocalRunning] = useState(false);
  const [remoteRunning, setRemoteRunning] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [patInput, setPatInput] = useState(() => {
    try {
      return localStorage.getItem(PAT_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [showPatBox, setShowPatBox] = useState(false);

  const fetchRuns = useCallback(async () => {
    setLoadingRuns(true);
    try {
      const res = await fetch(
        `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/actions/runs?per_page=4`,
      );
      if (!res.ok) throw new Error(`GitHub API ${res.status}`);
      const data = (await res.json()) as { workflow_runs?: WorkflowRunSummary[] };
      setRuns(data.workflow_runs ?? []);
    } catch {
      // Offline or rate-limited; ignore silently
    } finally {
      setLoadingRuns(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setStatusMessage(null);
    void fetchRuns();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, fetchRuns]);

  useEffect(() => {
    onUpdatingChange(localRunning || remoteRunning);
  }, [localRunning, remoteRunning, onUpdatingChange]);

  if (!open) return null;

  const handleLocalCollect = async () => {
    setLocalRunning(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/__ahnorch/collect', { method: 'POST' });
      const data = (await res.json()) as {
        ok: boolean;
        snapshot?: ConcertsSnapshot;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.snapshot) {
        throw new Error(data.error ?? `HTTP ${res.status}`);
      }
      onSnapshotUpdated(data.snapshot);
      setStatusMessage({
        type: 'ok',
        text: `로컬 수집 완료: 총 ${data.snapshot.concerts.length}건이 반영되었습니다.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : '로컬 수집 실행 중 오류가 발생했습니다.',
      });
    } finally {
      setLocalRunning(false);
    }
  };

  const handleSavePat = () => {
    try {
      const trimmed = patInput.trim();
      if (trimmed) {
        localStorage.setItem(PAT_STORAGE_KEY, trimmed);
        setStatusMessage({ type: 'ok', text: 'GitHub 토큰을 브라우저에 저장했습니다.' });
      } else {
        localStorage.removeItem(PAT_STORAGE_KEY);
        setStatusMessage({ type: 'ok', text: '저장된 GitHub 토큰을 삭제했습니다.' });
      }
      setShowPatBox(false);
    } catch {
      setStatusMessage({ type: 'error', text: 'localStorage 저장에 실패했습니다.' });
    }
  };

  const handleRemoteDispatch = async () => {
    const token = patInput.trim();
    if (!token) {
      setShowPatBox(true);
      setStatusMessage({
        type: 'error',
        text: '원격 실행을 위해 GitHub 토큰(Actions write 권한)을 입력하거나 아래 링크에서 직접 실행해 주세요.',
      });
      return;
    }

    setRemoteRunning(true);
    setStatusMessage(null);
    try {
      const res = await fetch(
        `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}/dispatches`,
        {
          method: 'POST',
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ ref: 'main' }),
        },
      );

      if (!res.ok) {
        throw new Error(`GitHub Actions 실행 요청 실패 (HTTP ${res.status})`);
      }

      setStatusMessage({
        type: 'ok',
        text: 'GitHub Actions 수집 워크플로우를 실행했습니다. 약 1분 후 자동 배포가 완료됩니다.',
      });
      window.setTimeout(() => {
        void fetchRuns();
      }, 4000);
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : '원격 업데이트 요청에 실패했습니다.',
      });
    } finally {
      setRemoteRunning(false);
    }
  };

  const hasPat = Boolean(patInput.trim());

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="공연 일정 업데이트"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-neutral-800 dark:bg-neutral-900"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="absolute top-4 right-4 rounded-lg border border-neutral-200 bg-neutral-100 p-1.5 text-neutral-600 transition hover:bg-neutral-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="text-lg font-bold text-neutral-900 dark:text-neutral-50">
          공연 일정 업데이트
        </h2>
        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
          마지막 갱신: {formatIsoKst(snapshot.updatedAt)} · 총 {snapshot.concerts.length}건
        </p>

        {statusMessage && (
          <div
            className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs ${
              statusMessage.type === 'ok'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200'
                : 'border-red-300 bg-red-50 text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200'
            }`}
          >
            {statusMessage.type === 'ok' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Source Status */}
        <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 dark:border-neutral-800 dark:bg-neutral-950/60">
          <p className="mb-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            수집 소스 상태
          </p>
          <div className="space-y-1.5">
            {snapshot.sources.map((src) => (
              <div key={src.name} className="flex items-start justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="font-medium text-neutral-800 dark:text-neutral-200">
                    {src.name}
                  </span>
                  {src.message && (
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {src.message}
                    </p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    src.ok
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300'
                  }`}
                >
                  {src.ok ? `${src.count}건` : '유지'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 space-y-2.5">
          {import.meta.env.DEV && (
            <button
              type="button"
              onClick={handleLocalCollect}
              disabled={localRunning}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-neutral-950 transition hover:bg-amber-300 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${localRunning ? 'animate-spin' : ''}`} />
              <span>{localRunning ? '로컬 수집 실행 중...' : '로컬 수집 즉시 실행 (data/concerts.json 갱신)'}</span>
            </button>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRemoteDispatch}
              disabled={remoteRunning}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-400/60 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-60 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${remoteRunning ? 'animate-spin' : ''}`} />
              <span>
                {remoteRunning ? '실행 요청 중...' : 'GitHub Actions 즉시 업데이트'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowPatBox((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-xl border border-neutral-200 bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-700 transition hover:bg-neutral-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
              title="원격 업데이트용 GitHub 토큰 설정"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>{hasPat ? '토큰 변경' : '토큰 설정'}</span>
            </button>
          </div>

          {showPatBox && (
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-950/60">
              <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                GitHub Fine-grained PAT (Actions: Read and write 권한, 브라우저에만 저장)
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  type="password"
                  value={patInput}
                  onChange={(e) => setPatInput(e.target.value)}
                  placeholder="github_pat_..."
                  className="min-w-0 flex-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-neutral-900 outline-none focus:border-amber-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                />
                <button
                  type="button"
                  onClick={handleSavePat}
                  className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-neutral-950 hover:bg-amber-300"
                >
                  저장
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <a
              href={`https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-700 transition hover:bg-neutral-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
            >
              <span>GitHub Actions에서 실행</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-700 transition hover:bg-neutral-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>페이지 새로고침</span>
            </button>
          </div>
        </div>

        {/* Recent GitHub Actions Runs */}
        <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 dark:border-neutral-800 dark:bg-neutral-950/60">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              최근 GitHub Actions 실행 이력
            </p>
            <button
              type="button"
              onClick={() => void fetchRuns()}
              disabled={loadingRuns}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
            >
              <RefreshCw className={`h-3 w-3 ${loadingRuns ? 'animate-spin' : ''}`} />
              <span>조회</span>
            </button>
          </div>

          {runs.length === 0 ? (
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              실행 이력을 불러오지 못했습니다.
            </p>
          ) : (
            <div className="space-y-1.5">
              {runs.map((run) => {
                const badge = getRunBadge(run);
                return (
                  <a
                    key={run.id}
                    href={run.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded-lg border border-transparent px-2 py-1 text-xs transition hover:border-neutral-200 hover:bg-white dark:hover:border-neutral-800 dark:hover:bg-neutral-900"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-neutral-800 dark:text-neutral-200">
                        {run.name}
                      </p>
                      <p className="text-[10px] text-neutral-500 tabular-nums">
                        {formatIsoKst(run.created_at)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
