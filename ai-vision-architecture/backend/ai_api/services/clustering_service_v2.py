"""Compatibility shim for legacy clustering service imports."""

from ai_api.services.clustering_service import (
    ClusteringConfigV2,
    ClusteringServiceV2,
    clustering_service,
)

__all__ = ["ClusteringConfigV2", "ClusteringServiceV2", "clustering_service"]
