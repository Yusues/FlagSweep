/** A feature flag as reported by a provider. */
export interface Flag {
  key: string;
  name?: string;
  archived?: boolean;
  tags?: string[];
  /** Creation time as epoch milliseconds, when the provider exposes it. */
  createdAt?: number;
}

/** A source of feature flags (LaunchDarkly, a local file, ...). */
export interface Provider {
  readonly name: string;
  listFlags(): Promise<Flag[]>;
}
