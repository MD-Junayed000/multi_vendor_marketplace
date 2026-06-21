"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Clock, Star, Shield, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useService } from "@/hooks/use-services";
import { useCartStore } from "@/stores/cart-store";
import { useSession } from "next-auth/react";

export default function ServiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const setItem = useCartStore((state) => state.setItem);
  const id = params.id as string;

  const { data, isLoading } = useService(id);
  const service = data?.data;

  const handleBookNow = () => {
    if (!session) {
      router.push("/auth/signin");
      return;
    }
    if (service) {
      setItem({
        serviceId: service.id,
        vendorId: service.vendor_id,
        title: service.title,
        price: parseFloat(service.price),
        durationMinutes: service.duration_minutes,
        vendorName: service.vendor?.business_name || "Unknown Vendor",
      });
      router.push("/checkout");
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="mb-4 h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <p className="text-lg text-muted-foreground">Service not found</p>
        <Link href="/services">
          <Button variant="ghost" className="mt-4">
            Back to Services
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Link
        href="/services"
        className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Services
      </Link>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2">
          <h1 className="text-3xl font-bold">{service.title}</h1>
          {service.category && (
            <Badge variant="outline" className="mt-2">
              {service.category.name}
            </Badge>
          )}

          <div className="mt-6">
            <h2 className="text-lg font-semibold">Description</h2>
            <p className="mt-2 text-muted-foreground whitespace-pre-wrap">
              {service.description}
            </p>
          </div>

          <div className="mt-6 flex items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {service.duration_minutes} minutes
            </span>
          </div>

          {/* Vendor Info */}
          {service.vendor && (
            <Card className="mt-8">
              <CardHeader>
                <CardTitle className="text-lg">About the Provider</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <span className="text-lg font-semibold">
                      {service.vendor.business_name.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">
                        {service.vendor.business_name}
                      </h3>
                      {service.vendor.is_verified && (
                        <Shield className="h-4 w-4 text-primary" />
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                      <span>{parseFloat(service.vendor.rating).toFixed(1)}</span>
                    </div>
                  </div>
                </div>
                <Link href={`/vendors/${service.vendor.id}`}>
                  <Button variant="outline" size="sm" className="mt-4">
                    View Profile
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Booking Sidebar */}
        <div>
          <Card className="sticky top-20">
            <CardHeader>
              <CardTitle>Book This Service</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Price</span>
                <span className="text-2xl font-bold">
                  ${parseFloat(service.price).toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Duration</span>
                <span>{service.duration_minutes} min</span>
              </div>
              <Button onClick={handleBookNow} className="w-full" size="lg">
                Book Now
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                You can choose a date and time on the next step
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
