
# ===========================================
# DevArchAI Backend - Production Dockerfile
# ===========================================

ARG PYTHON_IMAGE=python:3.11.18-slim-trixie


# Production Dockerfile for DevArchAI Backend
FROM $PYTHON_IMAGE as base

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# Runtime OS dependencies only. Build toolchains (gcc, libpq-dev, golang-go) are
# installed in the builder stage so they never ship in the production image.
# `apt-get upgrade` pulls the latest Debian security fixes for base packages.
RUN apt-get update && apt-get upgrade -y && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/*

# ===========================================
# Builder Stage
# ===========================================
FROM base as builder

# Toolchain required to build wheels; not present in the final image.
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

# Build Python dependencies
RUN pip wheel --no-cache-dir --no-deps --wheel-dir /app/wheels -r requirements.txt

# ===========================================
# Production Stage
# ===========================================
FROM base as production

# Create non-root user
RUN groupadd --gid 1000 appgroup && \
    useradd --uid 1000 --gid appgroup --shell /bin/bash --create-home appuser

# Install the pinned IaC scanner in an isolated virtualenv. Checkov pins its
# transitive dependencies, so installing packages over the resolved set breaks pip check.
RUN python -m venv /opt/checkov \
    && /opt/checkov/bin/python -m pip install --no-cache-dir --upgrade pip setuptools \
    && /opt/checkov/bin/python -m pip install --no-cache-dir checkov==3.4.14 \
    && /opt/checkov/bin/python -m pip check \
    && ln -sf /opt/checkov/bin/checkov /usr/local/bin/checkov

# Refresh application packaging tools, then install the dependency wheels.
COPY --from=builder /app/wheels /wheels
RUN python -m pip install --no-cache-dir --upgrade pip setuptools wheel \
    && python -m pip install --no-cache-dir /wheels/* \
    && python -m pip check \
    && rm -rf /wheels

# Copy application code (build context filtered by .dockerignore)
COPY --chown=appuser:appgroup . .

# Create temp directory
RUN mkdir -p /tmp/devarchai && chown appuser:appgroup /tmp/devarchai

# Copy and set up entrypoint
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

# Switch to non-root user
USER appuser

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
    CMD curl -f http://localhost:8000/api/v1/ready || curl -f http://localhost:8000/api/v1/health || exit 1

# Run entrypoint which orchestrates: wait-for-db → migrate → validate → start
ENTRYPOINT ["/docker-entrypoint.sh"]
# Render and other PaaS hosts inject $PORT — must bind to it, not a hardcoded 8000.
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers ${UVICORN_WORKERS:-1}"]
