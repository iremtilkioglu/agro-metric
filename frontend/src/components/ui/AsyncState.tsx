import { useTranslation } from 'react-i18next'
import { AlertCircle, RefreshCw } from 'lucide-react'
import styles from './AsyncState.module.css'

type AsyncStateProps =
  | { state: 'loading' }
  | { state: 'empty' }
  | { state: 'error'; onRetry: () => void }

export function AsyncState(props: AsyncStateProps) {
  const { t } = useTranslation()

  if (props.state === 'loading') {
    return (
      <div
        className={styles.container}
        role="status"
        aria-busy="true"
      >
        <span className={styles.spinner} aria-hidden="true" />
        <p>{t('common.loading')}</p>
      </div>
    )
  }

  if (props.state === 'empty') {
    return (
      <div className={styles.container} role="status">
        <p>{t('common.noData')}</p>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.error} role="alert">
        <AlertCircle size={24} aria-hidden="true" />
        <p>{t('common.error')}</p>
      </div>

      <button
        type="button"
        className={styles.retry}
        onClick={props.onRetry}
      >
        <RefreshCw size={16} aria-hidden="true" />
        {t('common.retry')}
      </button>
    </div>
  )
}
