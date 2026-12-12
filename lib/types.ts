export type User = {
  id: number;
  email: string;
  role: string;
  full_name: string;
  username?: string;
  status?: string;
};

export type LoginResponse = {
  success: boolean;
  message: string;
  data: {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    user: User;
  };
};

export type Health = {
  status: string;
  version?: string;
};

export type Status =
  | "ONLINE"
  | "DEGRADED"
  | "UNREACHABLE"
  | "UNKNOWN"
  | "DISABLED"
  | "OFFLINE";

export type Profile = "auto" | "generic-snmp" | "cisco-ios" | "linux";

export type Source = "simulator" | "virtual" | "real";

export type Interface = {
  index: string;
  name?: string;
  admin_status?: number;
  oper_status?: number;
  in_bps?: number | null;
  out_bps?: number | null;
};

export type Telemetry = {
  snmp_ok: boolean;
  reachable?: boolean | null;
  latency_ms?: number | null;
  packet_loss?: number | null;
  cpu_pct?: number | null;
  memory_pct?: number | null;
  uptime_s?: number | null;
  sys_name?: string;
  sys_descr?: string;
  config_version?: number;
  interfaces?: Interface[];
};

export type Sample = {
  id: number;
  device_id: string;
  sample_id: string;
  observed_at: string;
  received_at: string;
  data: Telemetry;
  alerts: string[];
};

export type Device = {
  site_id: string;
  id: string;
  name: string;
  host: string;
  source: Source;
  profile: Profile;
  collector_id: string | null;
  snmp_port: number;
  credential_ref: string;
  enabled: boolean;
  config_version: number;
  archived_at: string | null;
  last_seen_at: string | null;
  status: Status;
  latest: Sample | null;
  active_alerts: string[];
};

export type DeviceInput = Pick<
  Device,
  | "id"
  | "name"
  | "host"
  | "source"
  | "profile"
  | "snmp_port"
  | "credential_ref"
  | "enabled"
> & {
  collector_id: string;
};

export type Collector = {
  site_id: string;
  id: string;
  name: string;
  enabled: boolean;
  poll_seconds: number;
  version: string | null;
  last_seen_at: string | null;
  created_at: string;
  updated_at: string;
  status: Status;
};

export type CollectorInput = Pick<Collector, "id" | "name" | "poll_seconds">;

export type Alert = {
  id: number;
  device_id: string;
  code: string;
  severity: string;
  status: "OPEN" | "ACKNOWLEDGED" | "RESOLVED";
  opened_at: string;
  last_observed_at: string;
  occurrences: number;
  acknowledged_at: string | null;
  resolved_at: string | null;
  resolution_reason: string | null;
};

export type AlertPage = {
  items: Alert[];
  total: number;
  limit: number;
  offset: number;
};

export type Rule = {
  code: string;
  metric: string;
  unit: string;
  max: number;
  default_threshold: number;
  threshold: number;
  enabled: boolean;
};

export type MetricKey =
  | "cpu_pct"
  | "memory_pct"
  | "latency_ms"
  | "packet_loss"
  | "sum_interface_in_bps"
  | "sum_interface_out_bps";

export type Stats = {
  count: number;
  avg: number | null;
  min: number | null;
  max: number | null;
};

export type Summary = {
  sample_count: number;
  online: number;
  degraded: number;
  unreachable: number;
  unknown: number;
  sample_availability_pct: number | null;
  metrics: Record<MetricKey, Stats>;
};

export type Analytics = {
  device_id: string;
  from: string;
  to: string;
  bucket: string;
  availability_method: string;
  throughput_method: string;
  summary: Summary;
  series: (Summary & {
    bucket_start: string;
  })[];
};

export type Site = {
  id: string;
  name: string;
  location: string;
  description: string;
  archived_at: string | null;
};
