import psutil
import logging
import time

logger = logging.getLogger("codeatlas.performance")


class PerformanceLogger:
    """
    Utility checking hardware resources (CPU, Memory) and execution durations 
    to log metrics and print alerts.
    """

    @staticmethod
    def log_resource_usage() -> None:
        try:
            cpu_pct = psutil.cpu_percent(interval=None)
            mem = psutil.virtual_memory()
            mem_pct = mem.percent
            
            logger.info(
                f"[SYSTEM METRICS] CPU Usage: {cpu_pct}% | "
                f"Memory Usage: {mem_pct}% (Available: {mem.available / (1024**2):.2f}MB)"
            )

            # Warning boundaries
            if cpu_pct > 85.0:
                logger.warning(f"High CPU utilization warning: {cpu_pct}%")
            if mem_pct > 90.0:
                logger.warning(f"High Memory utilization warning: {mem_pct}%")
        except Exception as e:
            logger.error(f"Failed to read process resource usage: {str(e)}")

    @staticmethod
    def log_db_duration(operation: str, duration_ms: float) -> None:
        logger.debug(f"[DATABASE] Operation: {operation} | Duration: {duration_ms:.2f}ms")
        if duration_ms > 1000.0:
            logger.warning(f"[DATABASE SLOW QUERY] Operation: {operation} took {duration_ms:.2f}ms")
