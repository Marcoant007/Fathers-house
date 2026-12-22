import { expect, it, vi } from "vitest";
import { getRecentAlbums } from "./albums";

const findMany = vi.hoisted(() => vi.fn());
vi.mock("@/lib/prisma", () => ({ prisma: { album: { findMany } } }));

it("busca só os três últimos álbuns públicos de qualquer evento, mesmo sem data das fotos", async () => {
  findMany.mockResolvedValueOnce([]);
  expect(await getRecentAlbums()).toEqual([]);
  expect(findMany).toHaveBeenCalledWith({
    where: { driveUrl: { not: null } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 3,
    select: { slug: true, title: true, takenOn: true, coverPath: true },
  });
});
