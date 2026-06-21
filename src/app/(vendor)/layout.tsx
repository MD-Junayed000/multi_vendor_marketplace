"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { LayoutDashboard, Package, ShoppingCart, Settings } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Sidebar from "@/components/layout/Sidebar";
import { Skeleton } from "@/components/ui/skeleton";

const vendorNavItems = [
  {
    label: "Dashboard",
    href: "/vendor/dashboard",
    icon: <LayoutDashboard className="h-4 w-4" />,
  },
  {
    label: "Services",
    href: "/vendor/services",
    icon: <Package className="h-4 w-4" />,
  },
  {
    label: "Orders",
    href: "/vendor/orders",
    icon: <ShoppingCart className="h-4 w-4" />,
  },
  {
    label: "Settings",
    href: "/vendor/settings",
    icon: <Settings className="h-4 w-4" />,
  },
];

export default function VendorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();

  if (status === "loading") {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <div className="flex flex-1">
          <aside className="hidden w-64 border-r lg:block">
            <div className="p-4 space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          </aside>
          <main className="flex-1 p-6">
            <Skeleton className="h-8 w-48 mb-4" />
            <Skeleton className="h-64 w-full" />
          </main>
        </div>
      </div>
    );
  }

  if (
    status === "unauthenticated" ||
    (session?.user?.role !== "VENDOR" && session?.user?.role !== "ADMIN")
  ) {
    router.push("/auth/signin");
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="flex flex-1">
        <Sidebar items={vendorNavItems} title="Vendor Panel" />
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </div>
    </div>
  );
}
