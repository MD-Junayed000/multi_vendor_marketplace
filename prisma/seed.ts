import { PrismaClient, Role, OrderStatus, TransactionStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Clean existing data (in reverse dependency order)
  await prisma.transaction.deleteMany();
  await prisma.order.deleteMany();
  await prisma.service.deleteMany();
  await prisma.category.deleteMany();
  await prisma.vendor.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 10);

  // Create users
  const admin = await prisma.user.create({
    data: {
      email: "admin@servehub.com",
      password_hash: passwordHash,
      full_name: "Admin User",
      role: Role.ADMIN,
      is_active: true,
    },
  });

  const vendorUser1 = await prisma.user.create({
    data: {
      email: "alice@servehub.com",
      password_hash: passwordHash,
      full_name: "Alice Johnson",
      role: Role.VENDOR,
      is_active: true,
    },
  });

  const vendorUser2 = await prisma.user.create({
    data: {
      email: "bob@servehub.com",
      password_hash: passwordHash,
      full_name: "Bob Williams",
      role: Role.VENDOR,
      is_active: true,
    },
  });

  const user1 = await prisma.user.create({
    data: {
      email: "charlie@servehub.com",
      password_hash: passwordHash,
      full_name: "Charlie Brown",
      role: Role.USER,
      is_active: true,
    },
  });

  const user2 = await prisma.user.create({
    data: {
      email: "diana@servehub.com",
      password_hash: passwordHash,
      full_name: "Diana Prince",
      role: Role.USER,
      is_active: true,
    },
  });

  const user3 = await prisma.user.create({
    data: {
      email: "eve@servehub.com",
      password_hash: passwordHash,
      full_name: "Eve Martinez",
      role: Role.USER,
      is_active: true,
    },
  });

  console.log("Created users:", { admin: admin.id, vendorUser1: vendorUser1.id, vendorUser2: vendorUser2.id });

  // Create vendors
  const vendor1 = await prisma.vendor.create({
    data: {
      user_id: vendorUser1.id,
      business_name: "Alice's Design Studio",
      description: "Professional graphic design and branding services for businesses of all sizes.",
      is_verified: true,
      rating: 4.8,
    },
  });

  const vendor2 = await prisma.vendor.create({
    data: {
      user_id: vendorUser2.id,
      business_name: "Bob's Tech Solutions",
      description: "Full-stack web development, DevOps consulting, and cloud architecture services.",
      is_verified: true,
      rating: 4.6,
    },
  });

  console.log("Created vendors:", { vendor1: vendor1.id, vendor2: vendor2.id });

  // Create categories
  const categories = await Promise.all([
    prisma.category.create({
      data: {
        name: "Web Development",
        slug: "web-development",
        icon: "Code",
        description: "Website and web application development services",
      },
    }),
    prisma.category.create({
      data: {
        name: "Graphic Design",
        slug: "graphic-design",
        icon: "Palette",
        description: "Visual design, branding, and creative services",
      },
    }),
    prisma.category.create({
      data: {
        name: "Digital Marketing",
        slug: "digital-marketing",
        icon: "TrendingUp",
        description: "SEO, social media, and online advertising services",
      },
    }),
    prisma.category.create({
      data: {
        name: "Consulting",
        slug: "consulting",
        icon: "Users",
        description: "Professional consulting and advisory services",
      },
    }),
    prisma.category.create({
      data: {
        name: "Photography",
        slug: "photography",
        icon: "Camera",
        description: "Professional photography and video production",
      },
    }),
  ]);

  console.log("Created categories:", categories.map((c) => c.name));

  // Create services (10 total)
  const services = await Promise.all([
    prisma.service.create({
      data: {
        vendor_id: vendor1.id,
        category_id: categories[1].id, // Graphic Design
        title: "Logo Design Package",
        description: "Custom logo design with 3 initial concepts, 2 revision rounds, and final files in all formats.",
        price: 299.99,
        duration_minutes: 4320, // 3 days
        is_active: true,
      },
    }),
    prisma.service.create({
      data: {
        vendor_id: vendor1.id,
        category_id: categories[1].id, // Graphic Design
        title: "Brand Identity Kit",
        description: "Complete brand identity including logo, color palette, typography guide, and business card design.",
        price: 799.99,
        duration_minutes: 10080, // 7 days
        is_active: true,
      },
    }),
    prisma.service.create({
      data: {
        vendor_id: vendor1.id,
        category_id: categories[4].id, // Photography
        title: "Product Photography Session",
        description: "Professional product photography for up to 10 items with white background and lifestyle shots.",
        price: 449.99,
        duration_minutes: 240, // 4 hours
        is_active: true,
      },
    }),
    prisma.service.create({
      data: {
        vendor_id: vendor2.id,
        category_id: categories[0].id, // Web Development
        title: "Custom Website Development",
        description: "Responsive website built with modern frameworks. Includes design, development, and deployment.",
        price: 2499.99,
        duration_minutes: 20160, // 14 days
        is_active: true,
      },
    }),
    prisma.service.create({
      data: {
        vendor_id: vendor2.id,
        category_id: categories[0].id, // Web Development
        title: "Landing Page Design",
        description: "High-converting landing page with A/B testing setup and analytics integration.",
        price: 599.99,
        duration_minutes: 7200, // 5 days
        is_active: true,
      },
    }),
    prisma.service.create({
      data: {
        vendor_id: vendor2.id,
        category_id: categories[0].id, // Web Development
        title: "E-commerce Store Setup",
        description: "Complete e-commerce solution with product management, payment processing, and order fulfillment.",
        price: 3499.99,
        duration_minutes: 30240, // 21 days
        is_active: true,
      },
    }),
    prisma.service.create({
      data: {
        vendor_id: vendor2.id,
        category_id: categories[3].id, // Consulting
        title: "Technical Architecture Review",
        description: "Comprehensive review of your system architecture with recommendations for scalability and performance.",
        price: 999.99,
        duration_minutes: 480, // 8 hours
        is_active: true,
      },
    }),
    prisma.service.create({
      data: {
        vendor_id: vendor1.id,
        category_id: categories[2].id, // Digital Marketing
        title: "Social Media Branding Package",
        description: "Consistent social media profile designs across all platforms with templates for posts and stories.",
        price: 349.99,
        duration_minutes: 4320, // 3 days
        is_active: true,
      },
    }),
    prisma.service.create({
      data: {
        vendor_id: vendor2.id,
        category_id: categories[2].id, // Digital Marketing
        title: "SEO Audit and Optimization",
        description: "Full SEO audit with keyword research, on-page optimization, and technical SEO improvements.",
        price: 699.99,
        duration_minutes: 7200, // 5 days
        is_active: true,
      },
    }),
    prisma.service.create({
      data: {
        vendor_id: vendor1.id,
        category_id: categories[3].id, // Consulting
        title: "Brand Strategy Consultation",
        description: "One-on-one brand strategy session including market analysis, positioning, and messaging framework.",
        price: 199.99,
        duration_minutes: 120, // 2 hours
        is_active: true,
      },
    }),
  ]);

  console.log("Created services:", services.length);

  // Create orders (5 orders)
  const orders = await Promise.all([
    prisma.order.create({
      data: {
        user_id: user1.id,
        service_id: services[0].id,
        vendor_id: vendor1.id,
        status: OrderStatus.COMPLETED,
        scheduled_at: new Date("2024-11-15T10:00:00Z"),
        total_amount: 299.99,
        notes: "Need the logo for a tech startup. Prefer modern, minimalist style.",
      },
    }),
    prisma.order.create({
      data: {
        user_id: user1.id,
        service_id: services[3].id,
        vendor_id: vendor2.id,
        status: OrderStatus.IN_PROGRESS,
        scheduled_at: new Date("2024-12-01T09:00:00Z"),
        total_amount: 2499.99,
        notes: "Building a portfolio website. Need responsive design with dark mode.",
      },
    }),
    prisma.order.create({
      data: {
        user_id: user2.id,
        service_id: services[1].id,
        vendor_id: vendor1.id,
        status: OrderStatus.CONFIRMED,
        scheduled_at: new Date("2024-12-10T14:00:00Z"),
        total_amount: 799.99,
        notes: "Rebranding for an established bakery. Want warm, inviting colors.",
      },
    }),
    prisma.order.create({
      data: {
        user_id: user3.id,
        service_id: services[6].id,
        vendor_id: vendor2.id,
        status: OrderStatus.PENDING,
        scheduled_at: new Date("2024-12-20T11:00:00Z"),
        total_amount: 999.99,
        notes: "Need architecture review for our microservices migration.",
      },
    }),
    prisma.order.create({
      data: {
        user_id: user2.id,
        service_id: services[8].id,
        vendor_id: vendor2.id,
        status: OrderStatus.CANCELLED,
        scheduled_at: new Date("2024-11-20T15:00:00Z"),
        total_amount: 699.99,
        notes: "Cancelled due to budget constraints.",
      },
    }),
  ]);

  console.log("Created orders:", orders.length);

  // Create transactions (one per order)
  const transactions = await Promise.all([
    prisma.transaction.create({
      data: {
        order_id: orders[0].id,
        payment_method: "credit_card",
        amount: 299.99,
        currency: "USD",
        status: TransactionStatus.COMPLETED,
        gateway_ref: "txn_mock_001_completed",
        paid_at: new Date("2024-11-15T10:05:00Z"),
      },
    }),
    prisma.transaction.create({
      data: {
        order_id: orders[1].id,
        payment_method: "credit_card",
        amount: 2499.99,
        currency: "USD",
        status: TransactionStatus.COMPLETED,
        gateway_ref: "txn_mock_002_completed",
        paid_at: new Date("2024-12-01T09:03:00Z"),
      },
    }),
    prisma.transaction.create({
      data: {
        order_id: orders[2].id,
        payment_method: "paypal",
        amount: 799.99,
        currency: "USD",
        status: TransactionStatus.COMPLETED,
        gateway_ref: "txn_mock_003_paypal",
        paid_at: new Date("2024-12-10T14:02:00Z"),
      },
    }),
    prisma.transaction.create({
      data: {
        order_id: orders[3].id,
        payment_method: "credit_card",
        amount: 999.99,
        currency: "USD",
        status: TransactionStatus.PENDING,
        gateway_ref: "txn_mock_004_pending",
      },
    }),
    prisma.transaction.create({
      data: {
        order_id: orders[4].id,
        payment_method: "credit_card",
        amount: 699.99,
        currency: "USD",
        status: TransactionStatus.REFUNDED,
        gateway_ref: "txn_mock_005_refunded",
        paid_at: new Date("2024-11-20T15:01:00Z"),
      },
    }),
  ]);

  console.log("Created transactions:", transactions.length);
  console.log("Database seeded successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
