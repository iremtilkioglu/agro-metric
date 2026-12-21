import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { KeyboardEvent } from 'react'
import { Search, ChevronDown, Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { CropResponse } from '../../types/api.generated'
import styles from './CropSelector.module.css'

interface CropSelectorProps {
  crops: readonly CropResponse[]
  category: string | null
  value: string | null
  label?: string
  disabled?: boolean
  onChange: (crop: CropResponse) => void
}

function normalizeSearch(value: string): string {
  return value
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .trim()
}

export function CropSelector({
  crops,
  category,
  value,
  label,
  disabled = false,
  onChange,
}: CropSelectorProps) {
  const { t } = useTranslation()
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)

  const selectedCrop = crops.find(
    (crop) => crop.crop_code === value,
  )

  const filteredCrops = useMemo(() => {
    const term = normalizeSearch(search)

    if (!term) {
      return crops.filter(
        (crop) =>
          category === null ||
          crop.category_code === category,
      )
    }

    return crops.filter((crop) =>
      normalizeSearch(crop.crop_name).includes(term),
    )
  }, [crops, category, search])

  const expanded = open && !disabled

  const activeCrop =
    expanded ? filteredCrops[activeIndex] : undefined

  const activeId = activeCrop
    ? `${id}-option-${activeIndex}`
    : undefined

  useEffect(() => {
    if (!activeId) return

    const option = listRef.current?.querySelector(
      '[data-active="true"]',
    )

    option?.scrollIntoView({ block: 'nearest' })
  }, [activeId])

  function closeList() {
    setOpen(false)
    setSearch('')
    setActiveIndex(-1)
  }

  function openList() {
    if (disabled) return

    setSearch('')
    setActiveIndex(-1)
    setOpen(true)
  }

  function selectCrop(crop: CropResponse) {
    onChange(crop)
    closeList()
    inputRef.current?.focus()
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.nativeEvent.isComposing) return

    if (
      event.key === 'ArrowDown' ||
      event.key === 'ArrowUp'
    ) {
      event.preventDefault()

      if (!expanded) {
        openList()
        return
      }

      if (filteredCrops.length === 0) return

      const direction =
        event.key === 'ArrowDown' ? 1 : -1

      setActiveIndex((current) => {
        if (current < 0) {
          return direction > 0
            ? 0
            : filteredCrops.length - 1
        }

        return Math.max(
          0,
          Math.min(
            filteredCrops.length - 1,
            current + direction,
          ),
        )
      })

      return
    }

    if (event.key === 'Enter' && expanded) {
      event.preventDefault()

      if (activeCrop) {
        selectCrop(activeCrop)
      } else if (filteredCrops.length === 1) {
        selectCrop(filteredCrops[0])
      }

      return
    }

    if (event.key === 'Escape' && expanded) {
      event.preventDefault()
      closeList()
    }

    if (event.key === 'Tab') {
      closeList()
    }
  }

  return (
    <div
      className={styles.selector}
      onBlur={(event) => {
        if (
          !event.currentTarget.contains(
            event.relatedTarget,
          )
        ) {
          closeList()
        }
      }}
    >
      <label htmlFor={`${id}-crop`}>
        {label ?? t('filters.crop')}
      </label>

      <div className={styles.control}>
        <Search size={17} aria-hidden="true" />

        <input
          ref={inputRef}
          id={`${id}-crop`}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={
            expanded ? `${id}-list` : undefined
          }
          aria-activedescendant={activeId}
          aria-describedby={`${id}-count`}
          disabled={disabled}
          value={
            expanded
              ? search
              : selectedCrop?.crop_name ?? ''
          }
          placeholder={t('filters.searchPlaceholder')}
          onClick={() => {
            if (!expanded) openList()
          }}
          onChange={(event) => {
            setOpen(true)
            setSearch(event.target.value)
            setActiveIndex(-1)
          }}
          onKeyDown={handleKeyDown}
        />

        <button
          type="button"
          className={styles.toggleButton}
          aria-label={t('filters.searchCrop')}
          aria-expanded={expanded}
          disabled={disabled}
          tabIndex={-1}
          onMouseDown={(event) =>
            event.preventDefault()
          }
          onClick={() => {
            inputRef.current?.focus()

            if (expanded) {
              closeList()
            } else {
              openList()
            }
          }}
        >
          <ChevronDown
            size={17}
            aria-hidden="true"
          />
        </button>
      </div>

      {expanded && (
        <div className={styles.popup}>
          <ul
            ref={listRef}
            id={`${id}-list`}
            role="listbox"
            aria-label={label ?? t('filters.crop')}
            className={styles.options}
          >
            {filteredCrops.map((crop, index) => (
              <li
                key={crop.crop_code}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={crop.crop_code === value}
                data-active={index === activeIndex}
                className={styles.option}
                onMouseDown={(event) =>
                  event.preventDefault()
                }
                onClick={() => selectCrop(crop)}
              >
                <span className={styles.optionText}>
                  <span>{crop.crop_name}</span>

                  <small>
                    {t(
                      `filters.shortCategories.${crop.category_code}`,
                      {
                        defaultValue: crop.category_name,
                      },
                    )}
                  </small>
                </span>

                {crop.crop_code === value && (
                  <Check
                    size={16}
                    aria-hidden="true"
                  />
                )}
              </li>
            ))}
          </ul>

          {filteredCrops.length === 0 && (
            <p className={styles.empty}>
              {t('filters.noSearchResults')}
            </p>
          )}
        </div>
      )}

      <p
        id={`${id}-count`}
        className={styles.resultCount}
        role="status"
      >
        {filteredCrops.length === 0
          ? t('filters.noSearchResults')
          : t('filters.resultCount', {
              count: filteredCrops.length,
            })}
      </p>
    </div>
  )
}
