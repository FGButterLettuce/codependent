import { createClerkClient, verifyToken } from "@clerk/backend";

export interface Account {
  readonly id: string;
  /** Verified addresses only, lowercase, the main one first. */
  readonly emails: ReadonlyArray<string>;
}

export interface Accounts {
  /** The signed-in person a page's token belongs to, or null. */
  readonly whoIs: (token: string) => Promise<Account | null>;
}

export function clerkAccounts(config: {
  readonly secretKey: string;
  readonly origin: string;
}): Accounts {
  const clerk = createClerkClient({ secretKey: config.secretKey });
  return {
    whoIs: async (token) => {
      const claims = await verifyToken(token, {
        secretKey: config.secretKey,
        // Only our own pages may act for someone who is signed in.
        authorizedParties: [config.origin],
      }).catch(() => null);
      if (claims === null) return null;
      const user = await clerk.users.getUser(claims.sub);
      return {
        id: user.id,
        emails: user.emailAddresses
          .filter((address) => address.verification?.status === "verified")
          .toSorted(
            (a, b) =>
              Number(b.id === user.primaryEmailAddressId) -
              Number(a.id === user.primaryEmailAddressId),
          )
          .map((address) => address.emailAddress.toLowerCase()),
      };
    },
  };
}
