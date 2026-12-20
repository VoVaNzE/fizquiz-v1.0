import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Card } from "./ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Page, PageHero, PageBody } from "./Page";
import { useSeo } from "../lib/seo";
import { useAuth } from "../context/AuthContext";
import { fetchLeaderboard, LeaderboardEntry } from "../services/userService";
import { Trophy, Loader2, AlertCircle, Medal } from "lucide-react";

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) return <Medal className="mx-auto text-amber-500" size={18} />;
  if (rank === 2) return <Medal className="mx-auto text-slate-400" size={18} />;
  if (rank === 3) return <Medal className="mx-auto text-amber-700" size={18} />;
  return <span className="stat-num text-sm text-muted-foreground">{rank}</span>;
}

export function LeaderboardPage() {
  const { user, token, isLoading: authLoading } = useAuth();

  useSeo({
    title: "Таблица лидеров — дуэли по физике ОГЭ | FizQuiz",
    description:
      "Рейтинг игроков FizQuiz по итогам дуэлей 1×1 на заданиях ОГЭ по физике. Система Эло, старт с 1000 очков.",
    path: "/leaderboard",
  });

  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;
    fetchLeaderboard(token)
      .then(({ leaderboard }) => setEntries(leaderboard))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Не удалось загрузить таблицу лидеров")
      );
  }, [authLoading, token]);

  return (
    <Page>
      <PageHero
        eyebrow="Рейтинг · система Эло"
        title="Таблица лидеров"
        description="Новые игроки стартуют с 1000 очков. Побеждайте в дуэлях, чтобы подниматься."
        icon={Trophy}
        back={{ to: "/duel", label: "К дуэлям" }}
      />

      <PageBody>
        {error && (
          <Card className="items-center gap-3 p-8 text-center">
            <AlertCircle className="text-warning" size={28} />
            <p className="text-sm text-muted-foreground">{error}</p>
          </Card>
        )}

        {!error && !entries && (
          <Card className="items-center p-10">
            <Loader2 className="animate-spin text-primary" size={26} />
          </Card>
        )}

        {!error && entries && entries.length === 0 && (
          <Card className="p-10 text-center text-sm text-muted-foreground">
            Пока никто не сыграл ни одной дуэли. Станьте первым.
          </Card>
        )}

        {!error && entries && entries.length > 0 && (
          <Card className="overflow-hidden p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-12 text-center">#</TableHead>
                  <TableHead>Игрок</TableHead>
                  <TableHead className="text-right">Рейтинг</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">В / Н / П</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => {
                  const isMe = !!user && entry.id === user.id;
                  return (
                    <TableRow key={entry.id} className={isMe ? "bg-secondary/60" : undefined}>
                      <TableCell className="text-center">
                        <RankBadge rank={entry.rank} />
                      </TableCell>
                      <TableCell className="max-w-[40vw] truncate">
                        {isMe ? (
                          <span className="text-primary">{entry.username} · вы</span>
                        ) : (
                          <Link to={`/profile/${entry.username}`} className="hover:underline">
                            {entry.username}
                          </Link>
                        )}
                      </TableCell>
                      <TableCell className="stat-num text-right">{entry.rating}</TableCell>
                      <TableCell className="hidden text-right text-sm tabular-nums text-muted-foreground sm:table-cell">
                        {entry.wins} / {entry.draws} / {entry.losses}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        )}
      </PageBody>
    </Page>
  );
}
