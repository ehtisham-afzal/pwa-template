import { Trans, useLingui } from "@lingui/react/macro";
import { createFileRoute } from "@tanstack/react-router";
import { desc, eq } from "drizzle-orm";
import { CheckCircle2, Trash2 } from "lucide-react";
import {
    type FormEvent,
    type ReactNode,
    useCallback,
    useEffect,
    useState,
} from "react";
import { Header } from "@/components/layout/header";
import { Badge } from "@/components/ui/badge";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbList,
    BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { db } from "@/db";
import { todos } from "@/db/schema";

export const Route = createFileRoute("/_authenticated/todo")({
    component: TodoRoute,
});

type TodoRecord = typeof todos.$inferSelect;

function TodoRoute() {
    const { t: translate } = useLingui();
    const [items, setItems] = useState<TodoRecord[]>([]);
    const [newTodoName, setNewTodoName] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const loadTodos = useCallback(async () => {
        try {
            setIsLoading(true);
            const rows = await db
                .select()
                .from(todos)
                .orderBy(desc(todos.created_at));
            setItems(rows);
            setError(null);
        } catch {
            setError(translate`Unable to load todos right now.`);
        } finally {
            setIsLoading(false);
        }
    }, [translate]);

    useEffect(() => {
        loadTodos().catch(() => undefined);
    }, [loadTodos]);

    async function handleCreateTodo(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const name = newTodoName.trim();
        if (!name) {
            return;
        }

        setIsSaving(true);
        try {
            const nowIso = new Date().toISOString();
            await db.insert(todos).values({
                id: crypto.randomUUID(),
                name,
                is_completed: 0,
                created_at: nowIso,
                updated_at: nowIso,
            });
            setNewTodoName("");
            await loadTodos();
        } catch {
            setError(translate`Unable to create this todo.`);
        } finally {
            setIsSaving(false);
        }
    }

    async function handleToggleTodo(todo: TodoRecord) {
        try {
            await db
                .update(todos)
                .set({
                    is_completed: todo.is_completed ? 0 : 1,
                    updated_at: new Date().toISOString(),
                })
                .where(eq(todos.id, todo.id));
            await loadTodos();
        } catch {
            setError(translate`Unable to update this todo.`);
        }
    }

    async function handleDeleteTodo(todoId: string) {
        try {
            await db.delete(todos).where(eq(todos.id, todoId));
            await loadTodos();
        } catch {
            setError(translate`Unable to delete this todo.`);
        }
    }

    const completedCount = items.filter((item) => item.is_completed === 1).length;
    let todosContent: ReactNode;

    if (isLoading) {
        todosContent = (
            <p className="text-muted-foreground text-sm">
                <Trans>Loading todos...</Trans>
            </p>
        );
    } else if (items.length === 0) {
        todosContent = (
            <p className="text-muted-foreground text-sm">
                <Trans>No todos yet. Add your first task above.</Trans>
            </p>
        );
    } else {
        todosContent = (
            <ul className="space-y-2">
                {items.map((item) => {
                    const isCompleted = item.is_completed === 1;
                    return (
                        <li
                            className="flex items-center justify-between rounded-lg border bg-background px-3 py-2"
                            key={item.id}
                        >
                            <div className="flex items-center gap-3">
                                <Checkbox
                                    aria-label={translate`Mark todo as complete`}
                                    checked={isCompleted}
                                    onCheckedChange={() => {
                                        handleToggleTodo(item).catch(() => undefined);
                                    }}
                                />
                                <span
                                    className={
                                        isCompleted ? "text-muted-foreground line-through" : ""
                                    }
                                >
                                    {item.name}
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                {isCompleted ? (
                                    <CheckCircle2 className="size-4 text-primary" />
                                ) : null}
                                <Button
                                    aria-label={translate`Delete todo`}
                                    onClick={() => {
                                        handleDeleteTodo(item.id).catch(() => undefined);
                                    }}
                                    size="icon-xs"
                                    variant="destructive"
                                >
                                    <Trash2 />
                                </Button>
                            </div>
                        </li>
                    );
                })}
            </ul>
        );
    }

    return (
        <>
            <Header className="border-b">
                <Breadcrumb>
                    <BreadcrumbList>
                        <BreadcrumbItem>
                            <BreadcrumbPage>
                                <Trans>Todo</Trans>
                            </BreadcrumbPage>
                        </BreadcrumbItem>
                    </BreadcrumbList>
                </Breadcrumb>
            </Header>

            <main className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between gap-3">
                            <CardTitle>
                                <Trans>Todo List</Trans>
                            </CardTitle>
                            <Badge variant="secondary">
                                {completedCount}/{items.length} <Trans>completed</Trans>
                            </Badge>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <form className="flex gap-2" onSubmit={handleCreateTodo}>
                                <Input
                                    aria-label={translate`New todo`}
                                    disabled={isSaving}
                                    onChange={(event) => setNewTodoName(event.target.value)}
                                    placeholder={translate`Add a new todo...`}
                                    value={newTodoName}
                                />
                                <Button
                                    disabled={isSaving || newTodoName.trim().length === 0}
                                    type="submit"
                                >
                                    <Trans>Add</Trans>
                                </Button>
                            </form>

                            {error ? (
                                <p className="text-destructive text-sm">{error}</p>
                            ) : null}

                            {todosContent}
                        </CardContent>
                    </Card>
                </div>
            </main>
        </>
    );
}
