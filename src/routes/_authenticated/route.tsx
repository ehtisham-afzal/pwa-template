import { createFileRoute, Outlet } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { powerSyncDb } from "@/db";
import { connector } from "@/db/connector";

export const Route = createFileRoute("/_authenticated")({
	component: RouteComponent,
});

interface LayoutProps {
	children?: ReactNode;
}

function RouteComponent({ children }: LayoutProps) {
	useEffect(() => {
		connector
			.signInAnonymously()
			.then(() => powerSyncDb.connect(connector))
			.catch((error) =>
				console.error("Failed to initialize Supabase/PowerSync:", error)
			);
	}, []);

	return (
		<SidebarProvider>
			<AppSidebar />
			<SidebarInset className="bg-muted/20">
				{children ?? <Outlet />}
			</SidebarInset>
		</SidebarProvider>
	);
}
