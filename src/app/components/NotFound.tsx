import { Link } from "react-router";
import { Button } from "./ui/button";
import { Page, PageBody } from "./Page";
import { useSeo } from "../lib/seo";

export function NotFound() {
  useSeo({ title: "Страница не найдена | FizQuiz", path: "/404", noindex: true });

  return (
    <Page>
      <PageBody className="text-center">
        <p className="stat-num text-6xl text-primary">404</p>
        <h1 className="mt-3">Такой страницы нет</h1>
        <p className="mt-2 text-muted-foreground">
          Возможно, ссылка устарела или в адресе опечатка.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild>
            <Link to="/">На главную</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/subjects/3">К темам физики</Link>
          </Button>
        </div>
      </PageBody>
    </Page>
  );
}
