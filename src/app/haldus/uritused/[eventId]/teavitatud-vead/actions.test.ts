import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  editor: vi.fn(),
  database: vi.fn(),
  issues: vi.fn(),
}));
vi.mock("@/auth/session", () => ({ requireEventEditor: mocks.editor }));
vi.mock("@/db/client", () => ({ getDatabase: mocks.database }));
vi.mock("@/issues/system-issues", () => ({ loadSystemIssues: mocks.issues }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
import {
  resolveSystemIssueAction,
  updateResultErrorReportAction,
} from "./actions";
describe("veateadete kirjutamisõigused", () => {
  beforeEach(() => vi.clearAllMocks());
  it.each(["entrant", "director", "awarder", "representative"])(
    "keelab rolli %s otsepäringu enne andmete lugemist või kirjutamist",
    async (role) => {
      mocks.editor.mockResolvedValue({ role, user: { id: "u" } });
      const data = new FormData();
      data.set("eventId", "e");
      data.set("reportId", "r");
      data.set("intent", "resolve");
      await expect(resolveSystemIssueAction(data)).rejects.toThrow("õigus");
      await expect(updateResultErrorReportAction(data)).rejects.toThrow(
        "õigus",
      );
      data.set("intent", "save");
      await expect(updateResultErrorReportAction(data)).rejects.toThrow(
        "õigus",
      );
      expect(mocks.database).not.toHaveBeenCalled();
      expect(mocks.issues).not.toHaveBeenCalled();
    },
  );
});
