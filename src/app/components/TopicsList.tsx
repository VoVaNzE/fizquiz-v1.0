import { Link, useParams, useNavigate } from "react-router";
import { Button } from "./ui/button";
import { subjects } from "../data/subjects";
import { ChevronRight, FileText } from "lucide-react";
import { Page, PageHero, PageBody } from "./Page";
import { useSeo, breadcrumbLd } from "../lib/seo";

export function TopicsList() {
  const { subjectId } = useParams();
  const navigate = useNavigate();

  const subject = subjects.find((s) => s.id === Number(subjectId));

  useSeo({
    title: subject
      ? `${subject.name} для ОГЭ — все ${subject.topics.length} тем: теория и задания ФИПИ | FizQuiz`
      : "Темы для подготовки к ОГЭ | FizQuiz",
    description: subject
      ? `Все темы ОГЭ по предмету «${subject.name}»: краткая теория и задания из открытого банка ФИПИ с ответами и тренажёром с автопроверкой.`
      : undefined,
    path: `/subjects/${subjectId}`,
    jsonLd: subject
      ? breadcrumbLd([
          { name: "Главная", path: "/" },
          { name: subject.name, path: `/subjects/${subjectId}` },
        ])
      : undefined,
  });

  if (!subject) {
    return (
      <Page>
        <PageBody className="text-center">
          <h1 className="mb-3">Предмет не найден</h1>
          <p className="mb-6 text-muted-foreground">
            Такого предмета нет — вернитесь на главную и выберите заново.
          </p>
          <Button onClick={() => navigate("/")}>На главную</Button>
        </PageBody>
      </Page>
    );
  }

  return (
    <Page>
      <PageHero
        eyebrow={`${subject.name} · ОГЭ`}
        title={
          <span className="flex items-center gap-3">
            <span aria-hidden className="text-3xl sm:text-4xl">
              {subject.icon}
            </span>
            {subject.name}
          </span>
        }
        description={subject.description}
        back={{ to: "/", label: "На главную" }}
      />

      <PageBody>
        <p className="eyebrow mb-3">Программа</p>
        <h2 className="mb-6">
          {subject.topics.length} тем для изучения
        </h2>

        <div className="grid gap-3 sm:grid-cols-2">
          {subject.topics.map((topic, i) => (
            <Link
              key={topic.id}
              to={`/subjects/${subject.id}/topics/${topic.id}`}
              className="group flex items-center gap-4 rounded-xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md sm:p-5"
            >
              <span className="stat-num shrink-0 text-lg text-muted-foreground/60">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-base">{topic.title}</h3>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <FileText size={13} />
                  Задания ФИПИ · PDF с теорией
                </p>
              </div>
              <ChevronRight
                size={18}
                className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
              />
            </Link>
          ))}
        </div>
      </PageBody>
    </Page>
  );
}
