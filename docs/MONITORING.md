# Monitoring & Observability Guide - HRIP

Complete guide to monitoring the Healthcare Revenue Intelligence Platform with Prometheus, Grafana, and AlertManager.

## Table of Contents

1. [Architecture](#architecture)
2. [Components](#components)
3. [Setup & Installation](#setup--installation)
4. [Dashboards](#dashboards)
5. [Alerts](#alerts)
6. [Metrics](#metrics)
7. [Log Aggregation](#log-aggregation)
8. [Troubleshooting](#troubleshooting)

## Architecture

```
┌────────────────────────────────────────────────────────┐
│                    Applications                         │
│  ┌────────────┐              ┌────────────┐            │
│  │    API     │              │    Web     │            │
│  └──────┬─────┘              └──────┬─────┘            │
│         │ /metrics                  │                   │
│         └──────────────┬────────────┘                   │
└────────────────────────┼──────────────────────────────┘
                         │
         ┌───────────────▼───────────────┐
         │  Exporters & Collectors       │
         │ ┌─────────────────────────┐   │
         │ │ Node Exporter (System)  │   │
         │ │ Postgres Exporter (DB)  │   │
         │ │ Redis Exporter (Cache)  │   │
         │ └─────────────────────────┘   │
         └───────────────┬───────────────┘
                         │
         ┌───────────────▼───────────────┐
         │    Prometheus (TSDB)          │
         │  (Data Collection & Storage)  │
         └───────────────┬───────────────┘
           ┌─────────────┼─────────────┐
           │             │             │
      ┌────▼───┐  ┌─────▼──┐  ┌──────▼────┐
      │ Grafana│  │ Alerts │  │   Loki    │
      │(Visual)│  │(Manager)  │(Logs)    │
      └────────┘  └────┬──┘  └───────────┘
                       │
         ┌─────────────▼──────────┐
         │ Slack / PagerDuty      │
         │ Email / Webhooks       │
         └────────────────────────┘
```

## Components

### Prometheus
- **Purpose**: Time-series database for metrics
- **Port**: 9090
- **Retention**: 30 days
- **Scrape Interval**: 15s (configurable per job)
- **Data Location**: `/prometheus`

### Grafana
- **Purpose**: Visualization and dashboards
- **Port**: 3001
- **Default Credentials**: admin/admin (change in production)
- **Data Location**: `/var/lib/grafana`
- **Dashboards**: Pre-configured JSON dashboards

### AlertManager
- **Purpose**: Alert routing and management
- **Port**: 9093
- **Notification Channels**: Slack, PagerDuty, Email, Webhooks
- **Grouping**: Alerts grouped by alertname, cluster, service

### Exporters
- **Node Exporter** (9100): System metrics (CPU, memory, disk)
- **Postgres Exporter** (9187): Database metrics
- **Redis Exporter** (9121): Cache metrics
- **Loki** (3100): Log aggregation (optional)
- **Promtail**: Log shipper to Loki (optional)

## Setup & Installation

### Local Development

```bash
# Start monitoring stack with docker-compose
docker-compose -f docker-compose.yml -f docker-compose.monitoring.yml up

# Access services
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3001
- AlertManager: http://localhost:9093
- API: http://localhost:3001 (with /metrics endpoint)
```

### Environment Configuration

Create `.env` file for monitoring services:

```env
# Grafana
GRAFANA_USER=admin
GRAFANA_PASSWORD=secure_password

# AlertManager Integrations
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
PAGERDUTY_SERVICE_KEY=your_pagerduty_key
PAGERDUTY_DB_SERVICE_KEY=your_db_pagerduty_key
SMTP_PASSWORD=your_smtp_password

# Database
DB_USER=hrip
DB_PASSWORD=hrip_password
DB_NAME=hrip
```

### Production Deployment

```yaml
# Kubernetes deployment example
apiVersion: apps/v1
kind: Deployment
metadata:
  name: prometheus
spec:
  replicas: 1
  selector:
    matchLabels:
      app: prometheus
  template:
    metadata:
      labels:
        app: prometheus
    spec:
      containers:
      - name: prometheus
        image: prom/prometheus:latest
        ports:
        - containerPort: 9090
        volumeMounts:
        - name: config
          mountPath: /etc/prometheus
        - name: data
          mountPath: /prometheus
        resources:
          requests:
            cpu: 500m
            memory: 512Mi
          limits:
            cpu: 1000m
            memory: 1Gi
      volumes:
      - name: config
        configMap:
          name: prometheus-config
      - name: data
        persistentVolumeClaim:
          claimName: prometheus-pvc
```

## Dashboards

### 1. API Dashboard
Tracks API performance and health:

**Panels**:
- Request Rate: Requests per second by endpoint
- Error Rate: Errors per second with breakdown
- Response Time P95/P99: Latency percentiles
- Status Code Distribution: Pie chart of response codes
- Top Endpoints: Table of most requested routes
- Database Query Latency: Query performance by type

**Filters**:
- Time range (default: last 1 hour)
- Method (GET, POST, PUT, PATCH, DELETE)
- Status code range

**Access**: http://localhost:3001/d/api-dashboard

### 2. Business Metrics Dashboard
Tracks healthcare revenue KPIs:

**Panels**:
- Claims Processed: Total 24-hour claims
- Denial Rate: Current and trend
- Denial Prediction Accuracy: Model performance
- Revenue Leakage: Detected and recovered
- Claims Processing Rate: Claims per second
- Leakage by Type: Pie chart breakdown
- Recovery Rate: Leakage recovered vs detected

**Alerts**: Visual thresholds for critical metrics
**Access**: http://localhost:3001/d/business-dashboard

### 3. Database Dashboard
PostgreSQL health and performance:

**Panels**:
- Connection Count: Active, idle, waiting
- Query Latency: P50, P95, P99
- Transaction Rate: Commits and rollbacks
- Replication Lag: Primary-replica delay
- Cache Hit Ratio: Index and table cache
- Table Size: Largest tables

**Access**: http://localhost:3001/d/database-dashboard

### 4. System Health Dashboard
Infrastructure metrics:

**Panels**:
- CPU Usage: Per core and average
- Memory Usage: Used vs available
- Disk I/O: Read/write throughput
- Network I/O: Bytes in/out
- Disk Space: Usage per mount point
- System Load: 1, 5, 15 minute averages

**Access**: http://localhost:3001/d/system-dashboard

## Alerts

### Alert Configuration

Alerts are defined in `monitoring/prometheus/rules.yml` with three severity levels:

#### Critical Alerts (immediate notification)
- API error rate > 10%
- API response time P95 > 1 second
- Database down
- Database connection pool > 90% utilized
- Denial rate > 25%
- Revenue leakage > $500k/hour
- Disk space < 5%

**Actions**: Page on-call, Slack critical channel, Email

#### Warning Alerts (grouped notification)
- API error rate > 5%
- API response time P95 > 0.5 seconds
- Database query latency > 1 second
- High memory usage > 80%
- Denial rate > 15%
- Revenue leakage > $100k/hour

**Actions**: Slack warning channel, 5-minute group wait

#### Info Alerts (low priority)
- Deployment successful
- Metrics collection active
- Routine tasks completed

**Actions**: Slack info channel, 5-minute group wait

### Alert Routing

AlertManager routes alerts based on:

```yaml
routes:
  - match:
      severity: critical
    receiver: critical           # Slack + PagerDuty
  - match:
      severity: warning
    receiver: warning            # Slack only
  - match:
      severity: info
    receiver: info               # Info channel
```

### Notification Channels

#### Slack Integration

```
#critical-alerts - CRITICAL severity
#alerts - WARNING severity
#info - INFO severity
#api-alerts - API-specific
#database-alerts - Database-specific
#revenue-alerts - Business metrics
```

**Message Format**:
```
🚨 CRITICAL: High error rate detected on API
API error rate is 12.5% (threshold: 10%)
```

#### PagerDuty Integration

- CRITICAL API alerts trigger immediate incident
- CRITICAL database alerts trigger incident
- Deduplication by alertname
- Escalation after 15 minutes if unacknowledged

#### Email Alerts

Sent to:
- oncall@example.com (API critical)
- revenue-team@example.com (Business critical)
- dba-team@example.com (Database critical)

## Metrics

### Application Metrics (API)

```
# HTTP Metrics
http_request_duration_seconds        - Request duration histogram
http_requests_total                  - Total requests counter
http_errors_total                    - Total errors counter

# Database Metrics
db_query_duration_seconds            - Query duration histogram
db_connections_active                - Active connections gauge
db_connections_idle                  - Idle connections gauge
db_connections_waiting               - Waiting connections gauge

# Business Metrics
claims_processed_total               - Claims processed counter
claims_rejected_total                - Claims rejected counter
denial_prediction_accuracy           - Prediction accuracy gauge
denial_rate                          - Denial rate percentage gauge
revenue_leakage_detected_total       - Leakage detected counter
revenue_leakage_recovered_total      - Leakage recovered counter
```

### System Metrics (Node Exporter)

```
# CPU
node_cpu_seconds_total               - CPU time counter
process_cpu_seconds_total            - Process CPU time

# Memory
node_memory_MemTotal_bytes           - Total memory
node_memory_MemAvailable_bytes       - Available memory
process_resident_memory_bytes        - Process memory

# Disk
node_filesystem_size_bytes           - Filesystem size
node_filesystem_avail_bytes          - Available space
node_disk_read_bytes_total           - Disk read bytes
node_disk_write_bytes_total          - Disk write bytes

# Network
node_network_receive_bytes_total     - Network rx bytes
node_network_transmit_bytes_total    - Network tx bytes
```

### Database Metrics (Postgres Exporter)

```
pg_stat_activity_count               - Active connections
pg_stat_database_tup_fetched         - Rows fetched
pg_stat_database_tup_inserted        - Rows inserted
pg_stat_database_tup_updated         - Rows updated
pg_stat_database_tup_deleted         - Rows deleted
pg_database_size_bytes               - Database size
pg_table_size_bytes                  - Table size
pg_index_size_bytes                  - Index size
```

### Query Examples

**API Response Time Percentile**:
```promql
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))
```

**Error Rate Percentage**:
```promql
(rate(http_errors_total[5m]) / rate(http_requests_total[5m])) * 100
```

**Database Connection Utilization**:
```promql
db_connections_active / (db_connections_active + db_connections_idle)
```

**Revenue Leakage Recovery Rate**:
```promql
(increase(revenue_leakage_recovered_total[24h]) / increase(revenue_leakage_detected_total[24h])) * 100
```

## Log Aggregation

### Loki Setup (Optional)

```bash
# Start with Loki
docker-compose -f docker-compose.yml -f docker-compose.monitoring.yml --profile optional up

# Access Loki
- Loki: http://localhost:3100
- Promtail logs to Loki
- Grafana discovers logs in data sources
```

### Log Labels

Promtail ships logs with labels:
- `job`: Source (api, web, database)
- `instance`: Server/container name
- `level`: Log level (error, warn, info, debug)
- `service`: Service name

### Log Queries

In Grafana, query logs:

```logql
{job="api"} | level="error"
{instance="api-prod-1"} | "database connection"
{service="api"} | json | status=500
```

## Monitoring Best Practices

### 1. Alert Tuning

- **Avoid alert fatigue**: Adjust thresholds to reduce false positives
- **Use SLOs**: Alert when approaching SLO breach, not at breach
- **Test alerts**: Regularly verify notification channels work
- **Review silence rules**: Suppress non-actionable alerts

### 2. Dashboard Design

- **Signal to noise**: Focus on critical metrics only
- **Easy navigation**: Group related metrics logically
- **Color coding**: Use red/yellow/green for status
- **Documentation**: Add descriptions for complex metrics

### 3. Metric Collection

- **Cardinality limits**: Prevent metric explosion from high-cardinality labels
- **Retention policy**: Balance storage with query performance
- **Scrape intervals**: Adjust based on metric importance
- **Recording rules**: Pre-compute expensive queries

### 4. On-Call Runbooks

Create runbooks for common alerts:

```markdown
## High API Error Rate Alert

### Troubleshooting
1. Check recent deployments
2. Review error logs
3. Check database health
4. Monitor API metrics

### Resolution
- Rollback if recent deployment
- Scale up API instances
- Investigate specific error type
- Page database team if DB issue
```

## Troubleshooting

### Prometheus Issues

**No metrics appearing**:
```bash
# Check Prometheus targets
curl http://localhost:9090/api/v1/targets

# Check for scrape errors
# Visit http://localhost:9090 → Alerts
```

**High memory usage**:
- Reduce retention time: `--storage.tsdb.retention.time=7d`
- Reduce cardinality: Remove high-cardinality labels
- Use remote storage: Store metrics externally

**Slow queries**:
- Add recording rules for expensive queries
- Use `limit` in Grafana queries
- Index frequently accessed metrics

### Grafana Issues

**Dashboards not loading**:
```bash
# Check Prometheus connectivity
# Visit http://localhost:3001 → Configuration → Data Sources

# Verify dashboard JSON is valid
# Check Grafana logs
docker logs hrip-grafana | tail -50
```

**Auth issues**:
```bash
# Reset admin password
docker exec hrip-grafana grafana-cli admin reset-admin-password <new-password>
```

### AlertManager Issues

**Alerts not firing**:
```bash
# Check AlertManager config
curl http://localhost:9093/api/v1/alerts

# Verify alert rules in Prometheus
curl http://localhost:9090/api/v1/rules
```

**Notifications not sent**:
- Check webhook URL is accessible
- Verify credentials (Slack token, PagerDuty key)
- Check firewall rules for outbound connections
- Review AlertManager logs

### Performance Optimization

```yaml
# Prometheus tuning
--storage.tsdb.max-block-duration=2h
--storage.tsdb.min-block-duration=2h
--query.max-samples=10000000
--query.timeout=2m

# Grafana optimization
GF_DIAGNOSTICS_PROFILING_ENABLED=true
GF_DIAGNOSTICS_PROFILING_PORT=6060
```

## Monitoring Stack Checklist

- [ ] Prometheus scraping all targets
- [ ] Grafana dashboards configured
- [ ] AlertManager routing rules tested
- [ ] Slack/PagerDuty integration verified
- [ ] Alert thresholds tuned
- [ ] On-call runbooks created
- [ ] Regular backup of Prometheus data
- [ ] Database retention policy set
- [ ] Log aggregation configured
- [ ] Team trained on dashboards and alerts

## Additional Resources

- [Prometheus Documentation](https://prometheus.io/docs/)
- [Grafana Documentation](https://grafana.com/docs/)
- [AlertManager Documentation](https://prometheus.io/docs/alerting/alertmanager/)
- [PromQL Guide](https://prometheus.io/docs/prometheus/latest/querying/basics/)
- [Best Practices](https://prometheus.io/docs/practices/instrumentation/)

## Support

For monitoring issues:
1. Check component health: `docker ps`
2. Review logs: `docker logs <container>`
3. Check connectivity: `curl http://service:port`
4. Verify configuration: Review yml files
5. Contact monitoring team
