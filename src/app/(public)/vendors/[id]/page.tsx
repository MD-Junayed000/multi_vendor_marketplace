"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { Star, Shield, Clock, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useVendor } from "@/hooks/use-vendors";

export default function VendorProfilePage() {
  const params = useParams();
  const id = params.id as string;
  const { data, isLoading } = useVendor(id);
  const vendor = data?.data;

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="mb-4 h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <p className="text-lg text-muted-foreground">Vendor not found</p>
        <Link href="/vendors">
          <Button variant="ghost" className="mt-4">
            Back to Vendors
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Link
        href="/vendors"
        className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Vendors
      </Link>

      {/* Vendor Header */}
      <div className="mb-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
          <span className="text-3xl font-bold">
            {vendor.business_name.charAt(0)}
          </span>
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold">{vendor.business_name}</h1>
            {vendor.is_verified && (
              <Shield className="h-5 w-5 text-primary" />
            )}
          </div>
          <div className="mt-1 flex items-center gap-2">
            <div className="flex items-center gap-1">
              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
              <span className="font-medium">
                {parseFloat(vendor.rating).toFixed(1)}
              </span>
            </div>
            {vendor.is_verified && (
              <Badge variant="default">Verified Provider</Badge>
            )}
          </div>
          {vendor.description && (
            <p className="mt-2 text-muted-foreground">
              {vendor.description}
            </p>
          )}
        </div>
      </div>

      {/* Vendor Services */}
      <div>
        <h2 className="mb-4 text-2xl font-bold">Services</h2>
        {vendor.services && vendor.services.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {vendor.services
              .filter((s) => s.is_active)
              .map((service) => (
                <Link key={service.id} href={`/services/${service.id}`}>
                  <Card className="h-full transition-shadow hover:shadow-md">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-lg line-clamp-1">
                          {service.title}
                        </CardTitle>
                        <Badge variant="secondary">
                          ${parseFloat(service.price).toFixed(2)}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>{service.duration_minutes} min</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
          </div>
        ) : (
          <p className="text-muted-foreground">
            No services listed yet.
          </p>
        )}
      </div>
    </div>
  );
}
