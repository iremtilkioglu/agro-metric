// Generated from the Agro Metric OpenAPI contract.
// Do not edit manually.

export type AnalyticsOverviewResponse = { "province_count": number; "crop_count": number; "category_count": number; "indicator_count": number; "year_start"?: (number | null); "year_end"?: (number | null); "total_observations": number; "reported_observations": number; "zero_observations": number; "missing_observations": number; "valid_numeric_observations": number; "coverage_percentage": (number | null); }

export type ApiInfo = { "name": string; "version": string; "status": "running"; }

export type CategoryResponse = { "category_code": string; "category_name": string; }

export type CropResponse = { "crop_code": string; "crop_name": string; "category_code": string; "category_name": string; }

export type HTTPValidationError = { "detail"?: Array<ValidationError>; }

export type HealthResponse = { "status": "ok"; }

export type IndicatorResponse = { "indicator_code": string; "indicator_name": string; "unit_code": string; "unit_name": string; "requires_crop": boolean; }

export type LandTrendPoint = { "year": number; "total_area_da": (number | null); "total_area_hectares": (number | null); "provinces_with_numeric_data": number; "expected_province_count": number; "coverage_percentage": number; "is_complete_coverage": boolean; "annual_change_pct": (number | null); }

export type LandTrendResponse = { "province_code"?: (string | null); "province_name"?: (string | null); "indicator_code"?: string; "unit_code"?: string; "year_start": number; "year_end": number; "data": Array<LandTrendPoint>; }

export type MultiPolygonGeometry = { "type"?: "MultiPolygon"; "coordinates": Array<Array<Array<Array<number>>>>; }

export type ProductionMapItem = { "province_code": string; "province_name": string; "production_tonnes": (number | null); "production_share_pct": (number | null); "rank": (number | null); "value_status": "REPORTED" | "ZERO" | "MISSING" | "ABSENT"; }

export type ProductionMapResponse = { "crop_code": string; "crop_name": string; "category_code": string; "year": number; "indicator_code"?: string; "unit_code"?: string; "returned_count": number; "reported_production_tonnes": (number | null); "reported_count": number; "zero_count": number; "missing_count": number; "absent_count": number; "provinces_with_numeric_data": number; "expected_province_count": number; "coverage_percentage": number; "is_complete_coverage": boolean; "data": Array<ProductionMapItem>; }

export type ProductionTrendPoint = { "year": number; "reported_production_tonnes": (number | null); "reported_count": number; "zero_count": number; "missing_count": number; "absent_count": number; "provinces_with_numeric_data": number; "expected_province_count": number; "coverage_percentage": number; "is_complete_coverage": boolean; "annual_change_pct": (number | null); }

export type ProductionTrendResponse = { "crop_code": string; "crop_name": string; "category_code": string; "province_code"?: (string | null); "province_name"?: (string | null); "indicator_code"?: string; "unit_code"?: string; "year_start": number; "year_end": number; "data": Array<ProductionTrendPoint>; }

export type ProvinceFeature = { "type"?: "Feature"; "geometry": MultiPolygonGeometry; "properties": ProvinceProperties; }

export type ProvinceFeatureCollection = { "type"?: "FeatureCollection"; "features": Array<ProvinceFeature>; }

export type ProvinceProperties = { "province_code": string; "province_name": string; }

export type ProvinceRankingItem = { "rank": number; "province_code": string; "province_name": string; "production_tonnes": number; "production_share_pct": (number | null); "value_status": "REPORTED" | "ZERO"; }

export type ProvinceRankingResponse = { "crop_code": string; "crop_name": string; "category_code": string; "year": number; "indicator_code"?: string; "unit_code"?: string; "limit": number; "returned_count": number; "reported_production_tonnes": (number | null); "reported_count": number; "zero_count": number; "missing_count": number; "absent_count": number; "provinces_with_numeric_data": number; "expected_province_count": number; "coverage_percentage": number; "is_complete_coverage": boolean; "data": Array<ProvinceRankingItem>; }

export type ProvinceResponse = { "province_code": string; "province_name": string; }

export type ReadinessResponse = { "status": "ok" | "unavailable"; "database": "connected" | "disconnected"; }

export type ValidationError = { "loc": Array<(string | number)>; "msg": string; "type": string; "input"?: unknown; "ctx"?: Record<string, unknown>; }

export interface ApiEndpoints {
  "/": { query: Record<string, never>; response: ApiInfo; }
  "/api/v1/analytics/land-trend": { query: { "year_start"?: number; "year_end"?: number; "province_code"?: (string | null); }; response: LandTrendResponse; }
  "/api/v1/analytics/overview": { query: Record<string, never>; response: AnalyticsOverviewResponse; }
  "/api/v1/analytics/production-map": { query: { "crop_code": string; "year"?: number; }; response: ProductionMapResponse; }
  "/api/v1/analytics/production-trend": { query: { "crop_code": string; "year_start"?: number; "year_end"?: number; "province_code"?: (string | null); }; response: ProductionTrendResponse; }
  "/api/v1/analytics/province-ranking": { query: { "crop_code": string; "year"?: number; "limit"?: number; }; response: ProvinceRankingResponse; }
  "/api/v1/health": { query: Record<string, never>; response: HealthResponse; }
  "/api/v1/metadata/categories": { query: Record<string, never>; response: Array<CategoryResponse>; }
  "/api/v1/metadata/crops": { query: { "category"?: ("cereals" | "fruits" | "vegetables" | null); }; response: Array<CropResponse>; }
  "/api/v1/metadata/indicators": { query: Record<string, never>; response: Array<IndicatorResponse>; }
  "/api/v1/metadata/provinces": { query: Record<string, never>; response: Array<ProvinceResponse>; }
  "/api/v1/metadata/years": { query: Record<string, never>; response: Array<number>; }
  "/api/v1/ready": { query: Record<string, never>; response: ReadinessResponse; }
  "/api/v1/spatial/provinces": { query: Record<string, never>; response: ProvinceFeatureCollection; }
}
