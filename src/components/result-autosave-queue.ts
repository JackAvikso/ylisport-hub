export type AutosaveResponse = {
  error?: string;
  success?: string;
  version?: number;
};
export function formFingerprint(data: FormData): string {
  return JSON.stringify(
    [...data.entries()].filter(([key]) => key !== "version"),
  );
}

/** Serializes blurred snapshots; typing into the next field never changes an in-flight save. */
export class ResultAutosaveQueue {
  version: number;
  saved: string;
  busy = false;
  queued: FormData | null = null;
  constructor(
    version: number,
    initial: FormData,
    private save: (data: FormData) => Promise<AutosaveResponse>,
    private onError: (error: string) => void,
  ) {
    this.version = version;
    this.saved = formFingerprint(initial);
  }
  async enqueue(data: FormData): Promise<void> {
    this.queued = data;
    if (this.busy) return;
    this.busy = true;
    try {
      while (this.queued) {
        const next = this.queued;
        this.queued = null;
        const fingerprint = formFingerprint(next);
        if (fingerprint === this.saved) continue;
        next.set("version", String(this.version));
        let response: AutosaveResponse;
        try {
          response = await this.save(next);
        } catch {
          response = {
            error:
              "Salvestamine ebaõnnestus. Sisestus on alles; proovi uuesti.",
          };
        }
        if (response.error || response.version == null) {
          this.onError(
            response.error ??
              "Salvestamist ei saanud kinnitada. Proovi uuesti.",
          );
          this.queued = null;
          break;
        }
        this.version = response.version;
        this.saved = fingerprint;
        this.onError("");
      }
    } finally {
      this.busy = false;
    }
  }
}
