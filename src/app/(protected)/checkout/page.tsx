"use client";

import { useState } from "react";
import Link from "next/link";
import { ShoppingCart, Calendar, CreditCard, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCartStore } from "@/stores/cart-store";
import { useCreateOrder } from "@/hooks/use-orders";

export default function CheckoutPage() {
  const { item, scheduledAt, notes, setScheduledAt, setNotes, clearCart } =
    useCartStore();
  const createOrder = useCreateOrder();
  const [orderPlaced, setOrderPlaced] = useState(false);

  if (orderPlaced) {
    return (
      <div className="container mx-auto flex flex-col items-center justify-center px-4 py-16">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <CheckCircle className="h-8 w-8 text-green-600" />
        </div>
        <h1 className="mt-6 text-2xl font-bold">Order Placed!</h1>
        <p className="mt-2 text-muted-foreground">
          Your order has been placed successfully.
        </p>
        <div className="mt-6 flex gap-4">
          <Link href="/dashboard">
            <Button>View Orders</Button>
          </Link>
          <Link href="/services">
            <Button variant="outline">Browse More Services</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="container mx-auto flex flex-col items-center justify-center px-4 py-16">
        <ShoppingCart className="h-16 w-16 text-muted-foreground" />
        <h1 className="mt-6 text-2xl font-bold">Your Cart is Empty</h1>
        <p className="mt-2 text-muted-foreground">
          Browse our services to find something you need
        </p>
        <Link href="/services" className="mt-6">
          <Button>Browse Services</Button>
        </Link>
      </div>
    );
  }

  const handlePlaceOrder = async () => {
    try {
      await createOrder.mutateAsync({
        service_id: item.serviceId,
        scheduled_at: scheduledAt || undefined,
        notes: notes || undefined,
        payment_method: "credit_card",
      });
      clearCart();
      setOrderPlaced(true);
    } catch {
      // Error is handled by the mutation state
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-3xl font-bold">Checkout</h1>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Order Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Service Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />
                Order Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium">{item.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    by {item.vendorName} &middot; {item.durationMinutes} min
                  </p>
                </div>
                <span className="text-lg font-bold">
                  ${item.price.toFixed(2)}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Schedule */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Schedule (Optional)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                type="datetime-local"
                value={scheduledAt || ""}
                onChange={(e) => setScheduledAt(e.target.value || null)}
                min={new Date().toISOString().slice(0, 16)}
              />
              <p className="mt-2 text-xs text-muted-foreground">
                Leave empty for the vendor to contact you about scheduling
              </p>
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardHeader>
              <CardTitle>Additional Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <textarea
                className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                placeholder="Any special instructions or notes for the vendor..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </CardContent>
          </Card>
        </div>

        {/* Payment Summary */}
        <div>
          <Card className="sticky top-20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Payment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>${item.price.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Platform fee</span>
                  <span>$0.00</span>
                </div>
                <div className="border-t pt-2">
                  <div className="flex items-center justify-between font-medium">
                    <span>Total</span>
                    <span className="text-lg">${item.price.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <Button
                onClick={handlePlaceOrder}
                disabled={createOrder.isPending}
                className="w-full"
                size="lg"
              >
                {createOrder.isPending ? "Processing..." : "Place Order"}
              </Button>

              {createOrder.isError && (
                <p className="text-center text-sm text-destructive">
                  {createOrder.error?.message || "Failed to place order"}
                </p>
              )}

              <p className="text-center text-xs text-muted-foreground">
                Payment will be processed securely. This is a simulated payment
                for demonstration purposes.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
