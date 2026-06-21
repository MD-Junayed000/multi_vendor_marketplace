"use client";

import Link from "next/link";
import { Search, Star, Shield, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useServices } from "@/hooks/use-services";
import { useCategories } from "@/hooks/use-categories";
import { Skeleton } from "@/components/ui/skeleton";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export default function HomePage() {
  const { data: servicesData, isLoading: servicesLoading } = useServices();
  const { data: categoriesData, isLoading: categoriesLoading } =
    useCategories();

  const services = servicesData?.data?.slice(0, 6) ?? [];
  const categories = categoriesData?.data?.slice(0, 8) ?? [];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-b from-primary/5 to-background py-20">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
              Find Trusted Service Providers
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              Browse hundreds of verified professionals ready to help. Book
              services with confidence on ServeHub.
            </p>
            <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Link href="/services">
                <Button size="lg" className="gap-2">
                  <Search className="h-4 w-4" />
                  Browse Services
                </Button>
              </Link>
              <Link href="/auth/signup">
                <Button size="lg" variant="outline">
                  Become a Vendor
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-center text-3xl font-bold">Why ServeHub?</h2>
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              <div className="flex flex-col items-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">Verified Vendors</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  All service providers are vetted and verified for quality and
                  reliability.
                </p>
              </div>
              <div className="flex flex-col items-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <Star className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">Top Rated</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Real reviews from real customers help you find the best
                  providers.
                </p>
              </div>
              <div className="flex flex-col items-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <Clock className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">Easy Booking</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Book services in just a few clicks. Manage everything from your
                  dashboard.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Categories Section */}
        <section className="bg-muted/50 py-16">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Browse by Category</h2>
              <Link href="/categories">
                <Button variant="ghost" size="sm">
                  View All
                </Button>
              </Link>
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-4">
              {categoriesLoading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-24 rounded-lg" />
                  ))
                : categories.map((category) => (
                    <Link
                      key={category.id}
                      href={`/services?category=${category.slug}`}
                    >
                      <Card className="transition-colors hover:bg-accent">
                        <CardContent className="flex items-center gap-3 p-4">
                          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-lg">
                            {category.icon || "📋"}
                          </div>
                          <span className="font-medium">{category.name}</span>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
            </div>
          </div>
        </section>

        {/* Featured Services Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Featured Services</h2>
              <Link href="/services">
                <Button variant="ghost" size="sm">
                  View All
                </Button>
              </Link>
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {servicesLoading
                ? Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-48 rounded-lg" />
                  ))
                : services.map((service) => (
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
                          {service.vendor && (
                            <p className="text-sm text-muted-foreground">
                              by {service.vendor.business_name}
                            </p>
                          )}
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {service.description}
                          </p>
                          <div className="mt-3 flex items-center gap-2">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">
                              {service.duration_minutes} min
                            </span>
                            {service.category && (
                              <Badge variant="outline" className="ml-auto text-xs">
                                {service.category.name}
                              </Badge>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
