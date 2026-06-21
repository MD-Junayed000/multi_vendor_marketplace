import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div>
            <h3 className="text-lg font-semibold">ServeHub</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Find and book trusted service providers in your area.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold">Platform</h4>
            <ul className="mt-2 space-y-2">
              <li>
                <Link
                  href="/services"
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Browse Services
                </Link>
              </li>
              <li>
                <Link
                  href="/vendors"
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Our Vendors
                </Link>
              </li>
              <li>
                <Link
                  href="/categories"
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Categories
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold">For Vendors</h4>
            <ul className="mt-2 space-y-2">
              <li>
                <Link
                  href="/auth/signup"
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Become a Vendor
                </Link>
              </li>
              <li>
                <Link
                  href="/vendor/dashboard"
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Vendor Dashboard
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold">Support</h4>
            <ul className="mt-2 space-y-2">
              <li>
                <span className="text-sm text-muted-foreground">
                  help@servehub.io
                </span>
              </li>
              <li>
                <span className="text-sm text-muted-foreground">
                  1-800-SERVE
                </span>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-8 border-t pt-4">
          <p className="text-center text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} ServeHub. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
