import { Role } from "@prisma/client";
import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      role: Role;
      full_name: string;
      image?: string | null;
    };
  }

  interface User {
    id: string;
    email: string;
    role: Role;
    full_name: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    email: string;
    role: Role;
    full_name: string;
  }
}
