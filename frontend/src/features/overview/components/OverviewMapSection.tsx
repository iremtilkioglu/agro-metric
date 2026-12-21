import { AsyncState } from '../../../components/ui/AsyncState'
import { useAnalysisFilters } from '../../../hooks/useAnalysisFilters'
import { useProductionMap } from '../../../hooks/useProductionMap'
import { ProductionMapPanel } from '../../production/components/ProductionMapPanel'
import styles from '../OverviewPage.module.css'

export function OverviewMapSection() {
  const mapAnalysis = useAnalysisFilters('map')

  const mapProduction = useProductionMap(
    mapAnalysis.isReady ? mapAnalysis.filters : null,
  )

  return (
<div className={styles.analysisWorkspace}>
          {mapProduction.data ? (
            <ProductionMapPanel
              data={mapProduction.data}
              crops={mapAnalysis.allCrops}
              years={mapAnalysis.availableYears}
              onCropChange={(crop) =>
                mapAnalysis.setFilters({
                  crop: crop.crop_code,
                  category: crop.category_code,
                })
              }
              onYearChange={(year) =>
                mapAnalysis.setFilters({ year })
              }
              selectedProvince={
                mapAnalysis.filters?.province ?? null
              }
              onProvinceSelect={(province) =>
                mapAnalysis.setFilters({ province })
              }
            />
          ) : mapProduction.isError ? (
            <AsyncState
              state="error"
              onRetry={() => void mapProduction.refetch()}
            />
          ) : mapAnalysis.isError ? (
            <AsyncState
              state="error"
              onRetry={() => void mapAnalysis.retry()}
            />
          ) : mapAnalysis.isPending ||
            (mapAnalysis.isReady && mapProduction.isPending) ? (
            <AsyncState state="loading" />
          ) : (
            <AsyncState state="empty" />
          )}
        </div>
  )
}
