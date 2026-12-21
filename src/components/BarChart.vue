<template>
  <Teleport
    v-if="!databoxId || targetReady"
    :to="'#' + databoxId + '-' + databoxType + '-' + databoxSource"
    :disabled="!databoxId"
  >
    <div
      :ref="widgetId"
      class="widget_container fr-grid-row"
      :data-index="selectedIndex"
      :data-sub-chart="isSubChart"
    >
      <div class="fr-col-12">
        <div class="chart">
          <div class="tooltip">
            <div class="tooltip_header fr-text--sm fr-mb-0">{{ tooltipTitle }}</div>
            <div class="tooltip_body">
              <div class="tooltip_value">
                <div
                  v-for="(item, index) in tooltipValues"
                  :key="index"
                  class="tooltip_value-content"
                >
                  <span
                    class="tooltip_dot"
                    :style="{ backgroundColor: item.color }"
                  />
                  <p class="tooltip_place fr-mb-0">{{ item.value }}</p>
                </div>
              </div>
            </div>
          </div>

          <div
            v-if="isSubChart"
            :class="isSubLevel ? '' : 'fr-mt-6v'"
            :style="{ textAlign: 'center', position: 'relative' }"
          >
            <button
              v-if="isSubLevel"
              class="fr-btn fr-btn--sm fr-icon-arrow-go-back-fill fr-btn--icon-left fr-btn--tertiary-no-outline fr-ml-4w"
              :style="{ position: 'absolute', left: 0 }"
              @click="resetSub"
            >
              Retour
            </button>
            <p
              v-if="subTitle"
              class="fr-mb-0"
            >
              {{ subTitle }}
            </p>
          </div>

          <canvas
            :ref="chartId"
            role="img"
            :aria-labelledby="'title-' + databoxId"
          />

          <div class="chart_legend fr-mb-0 fr-mt-4v">
            <div
              v-for="(item, index) in nameParse"
              :key="index"
              class="flex fr-mt-3v fr-mb-1v"
            >
              <span
                class="legend_dot"
                :style="{
                  'background-color': Array.isArray(colorParse[index]) ? colorParse[index][0] : colorParse[index],
                }"
              />
              <p class="fr-text--sm fr-text--bold fr-ml-1w fr-mb-0">
                {{ capitalize(item) }}
              </p>
            </div>
          </div>

          <div
            v-if="date"
            class="flex fr-mt-1w"
          >
            <p class="fr-text--xs">Mise à jour : {{ date }}</p>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script>
import { BarController, BarElement, Chart } from 'chart.js';
import { chartMixins, configureChartDefaults } from '@/utils/global.js';
import { getColors } from '@/utils/colors.js';

Chart.register(BarController, BarElement);

export default {
  name: 'BarChart',
  mixins: [chartMixins],
  props: {
    databoxId: {
      type: String,
      default: null,
    },
    databoxType: {
      type: String,
      default: null,
    },
    databoxSource: {
      type: String,
      default: 'default',
    },
    x: {
      type: String,
      required: true,
    },
    y: {
      type: String,
      required: true,
    },
    subX: {
      type: String,
      default: null,
    },
    subY: {
      type: String,
      default: null,
    },
    xMin: {
      type: [Number, String],
      default: '',
    },
    xMax: {
      type: [Number, String],
      default: '',
    },
    yMin: {
      type: [Number, String],
      default: '',
    },
    yMax: {
      type: [Number, String],
      default: '',
    },
    name: {
      type: String,
      default: '',
    },
    stacked: {
      type: [Boolean, String],
      default: false,
    },
    horizontal: {
      type: [Boolean, String],
      default: false,
    },
    barSize: {
      type: [Number, String],
      default: 'flex',
    },
    maxBarSize: {
      type: [Number, String],
      default: 32,
    },
    date: {
      type: String,
      default: '',
    },
    aspectRatio: {
      type: [Number, String],
      default: 2,
    },
    highlightIndex: {
      type: [Array, String],
      default: () => [],
    },
    highlightColor: {
      type: String,
      default: '',
      validator: (value) => {
        const colorNames = getColors(0, 'keys');
        return value === '' || colorNames.includes(value);
      },
    },
    unitTooltip: {
      type: String,
      default: '',
    },
    paletteType: {
      type: String,
      default: 'categorical',
    },
    paletteColors: {
      type: [Array, String],
      default: () => [],
      validator: (value) => {
        const colorNames = getColors(0, 'keys');
        const colorsToCheck = typeof value === 'string' ? JSON.parse(value) : value;
        return colorsToCheck.every((color) => colorNames.includes(color));
      },
    },
  },
  data() {
    this.chart = undefined;

    return {
      widgetId: '',
      chartId: '',
      selectedIndex: -1,
      datasets: [],
      tooltipTitle: '',
      tooltipValues: [],
      labels: [],
      xparse: [],
      yparse: [],
      subXParse: [],
      subYParse: [],
      nameParse: [],
      colorParse: [],
      colorHover: [],
      isSubChart: false,
      isSubLevel: false,
      subTitle: null,
      targetReady: false,
    };
  },
  watch: {
    $props: {
      handler() {
        // Check if the chart is already created to prevent useless re-renders
        if (this.chartId) {
          this.resetData();
          this.getData();
          this.createChart();
        }
      },
      deep: true,
      immediate: true,
    },
    targetReady(val) {
      if (val) {
        this.$nextTick(() => {
          this.resetData();
          this.createChart();
        });
      }
    },
  },
  created() {
    configureChartDefaults();
    this.chartId = `dsfr-chart-${Math.floor(Math.random() * 1000)}`;
    this.widgetId = `dsfr-widget-${Math.floor(Math.random() * 1000)}`;
  },
  mounted() {
    if (!this.databoxId || !this.databoxType) {
      this.resetData();
      this.createChart();
    } else {
      const targetId = `${this.databoxId}-${this.databoxType}-${this.databoxSource}`;
      if (document.getElementById(targetId)) {
        this.targetReady = true;
      } else {
        this._targetObserver = new MutationObserver(() => {
          if (document.getElementById(targetId)) {
            this._targetObserver.disconnect();
            this.targetReady = true;
          }
        });
        this._targetObserver.observe(document.body, { childList: true, subtree: true });
      }
    }

    document.documentElement.addEventListener('dsfr.theme', this.changeColors);
  },
  beforeUnmount() {
    document.documentElement.removeEventListener('dsfr.theme', this.changeColors);
    if (this._targetObserver) {
      this._targetObserver.disconnect();
    }
  },
  methods: {
    resetData() {
      if (this.chart) {
        this.chart.destroy();
      }
      this.datasets = [];
      this.labels = [];
      this.xparse = [];
      this.yparse = [];
      this.subXParse = [];
      this.subYParse = [];
      this.nameParse = [];
      this.colorParse = [];
      this.colorHover = [];
    },
    getData() {
      // Parsing des données
      try {
        this.xparse = JSON.parse(this.x);
        this.yparse = JSON.parse(this.y);
        this.subXParse = JSON.parse(this.subX);
        this.subYParse = JSON.parse(this.subY);
      } catch (error) {
        console.error('Erreur lors du parsing des données x ou y:', error);
        return;
      }

      if (this.subXParse && this.subYParse) {
        this.isSubChart = true;
      }

      let tmpNameParse = [];
      if (this.name) {
        try {
          tmpNameParse = JSON.parse(this.name);
        } catch (error) {
          console.error('Erreur lors du parsing de name:', error);
        }
      }

      this.nameParse = [];
      for (let i = 0; i < this.yparse.length; i++) {
        if (tmpNameParse[i]) {
          this.nameParse.push(tmpNameParse[i]);
        } else {
          this.nameParse.push(`Série ${i + 1}`);
        }
      }

      // Assignation des labels
      this.labels = this.xparse[0];

      // Chargement des couleurs
      this.loadColors();

      // Préparation des datasets
      this.datasets = this.yparse.map((dataset, i) => ({
        data: dataset,
        borderColor: this.colorParse[i],
        backgroundColor: this.colorParse[i],
        hoverBorderColor: this.colorHover[i],
        hoverBackgroundColor: this.colorHover[i],
        barThickness: this.barSize,
        ...(this.maxBarSize ? { maxBarThickness: this.maxBarSize } : {}),
      }));
    },
    loadColors() {
      const colors = getColors(this.yparse[0].length, this.paletteType, this.paletteColors, this.highlightIndex, this.highlightColor);
      this.colorParse = colors.background;
      this.colorHover = colors.hover;
      // When the chart is stacked, we need to make sure all datasets have the same color
      if ([true, 'true', ''].includes(this.stacked) && this.paletteType === 'gradient') {
        this.colorParse = this.colorParse[0];
        this.colorHover = this.colorHover[0];
      }
    },
    createChart() {
      if (this.chart) {
        this.chart.destroy();
      }

      this.getData();

      const ctx = this.$refs[this.chartId].getContext('2d');

      this.chart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: this.labels,
          datasets: this.datasets,
        },
        options: {
          indexAxis: [true, 'true', ''].includes(this.horizontal) ? 'y' : 'x',
          aspectRatio: this.aspectRatio,
          scales: {
            x: {
              offset: ![true, 'true', ''].includes(this.horizontal),
              stacked: [true, 'true', ''].includes(this.stacked),
              grid: {
                drawTicks: false,
                drawOnChartArea: [true, 'true', ''].includes(this.horizontal),
              },
              ticks: {
                padding: [true, 'true', ''].includes(this.horizontal) ? 5 : 15,
              },
              ...(this.xMin ? { suggestedMin: this.xMin } : {}),
              ...(this.xMax ? { suggestedMax: this.xMax } : {}),
            },
            y: {
              stacked: [true, 'true', ''].includes(this.stacked),
              offset: [true, 'true', ''].includes(this.horizontal),
              grid: {
                drawTicks: false,
                drawOnChartArea: ![true, 'true', ''].includes(this.horizontal),
              },
              border: {
                dash: [3],
              },
              ticks: {
                autoSkip: false,
                padding: 5,
              },
              ...(this.yMin ? { suggestedMin: this.yMin } : {}),
              ...(this.yMax ? { suggestedMax: this.yMax } : {}),
            },
          },
          plugins: {
            legend: {
              display: false,
            },
            tooltip: {
              enabled: false,
              mode: 'index',
              displayColors: false,
              backgroundColor: '#6b6b6b',
              callbacks: {
                label: (tooltipItems) => this.datasets.map((set) => this.formatNumber(set.data[tooltipItems.dataIndex])),
                title: (tooltipItems) => tooltipItems[0].label,
                labelTextColor: () => this.colorParse,
              },
              external: (context) => {
                // Tooltip Element
                const dom = document.getElementById(`${this.databoxId}-${this.databoxType}-${this.databoxSource}`) || this.$el.nextElementSibling;

                const tooltipEl = dom.querySelector('.tooltip');

                const tooltipModel = context.tooltip;

                if (!tooltipEl) {
                  return;
                }

                // Hide if no tooltip
                if (!tooltipModel || tooltipModel.opacity === 0) {
                  tooltipEl.style.visibility = 'hidden';
                  return;
                }

                // Set tooltip position classes
                tooltipEl.classList.remove('above', 'below', 'no-transform');
                if (tooltipModel.yAlign) {
                  tooltipEl.classList.add(tooltipModel.yAlign);
                } else {
                  tooltipEl.classList.add('no-transform');
                }

                // Set tooltip content
                if (tooltipModel.body) {
                  const titleLines = tooltipModel.title || [];
                  const bodyLines = [tooltipModel.body.map((bodyItem) => bodyItem.lines).flat()];

                  // Set the title in the tooltip header
                  this.tooltipTitle = titleLines[0];

                  // Iterate over bodyLines to set the color and value in the tooltip
                  const tooltipValues = [];
                  bodyLines[0].forEach((line, i) => {
                    if (line && line !== 'NaN' && tooltipModel.dataPoints[i]) {
                      const { datasetIndex, dataIndex } = tooltipModel.dataPoints[i];

                      const color = Array.isArray(this.colorParse[datasetIndex]) ? this.colorParse[datasetIndex][dataIndex] : this.colorParse[datasetIndex];

                      const displayValue = `${line}${this.unitTooltip ? ` ${this.unitTooltip}` : ''}`;

                      tooltipValues.push({ color, value: displayValue });
                    }
                  });
                  this.tooltipValues = tooltipValues;
                }

                // Position the tooltip
                this.$nextTick(() => {
                  const { offsetLeft: positionX, offsetTop: positionY } = this.chart.canvas;

                  const canvasWidth = Number(this.chart.canvas.style.width.replace(/\D/g, ''));
                  const canvasHeight = Number(this.chart.canvas.style.height.replace(/\D/g, ''));

                  let tooltipX = positionX + tooltipModel.caretX + 10;
                  let tooltipY = positionY + tooltipModel.caretY - 20;
                  if (tooltipX + tooltipEl.clientWidth > positionX + canvasWidth) {
                    tooltipX = positionX + tooltipModel.caretX - tooltipEl.clientWidth - 10;
                  }
                  if (tooltipY + tooltipEl.clientHeight > positionY + 0.9 * canvasHeight) {
                    tooltipY = positionY + tooltipModel.caretY - tooltipEl.clientHeight + 20;
                  }
                  if (tooltipX < positionX) {
                    tooltipX = positionX + tooltipModel.caretX - tooltipEl.clientWidth / 2;
                    tooltipY = positionY + tooltipModel.caretY - tooltipEl.clientHeight - 20;
                  }

                  tooltipEl.style.position = 'absolute';
                  tooltipEl.style.padding = `${tooltipModel.padding}px ${tooltipModel.padding}px`;
                  tooltipEl.style.pointerEvents = 'none';
                  tooltipEl.style.left = `${tooltipX}px`;
                  tooltipEl.style.top = `${tooltipY}px`;
                  tooltipEl.style.visibility = 'visible';
                });
              },
            },
          },
          onClick: (e) => {
            if (!this.subYParse) {
              return;
            }

            const activePoints = this.chart.getElementsAtEventForMode(e, 'nearest', { intersect: true }, true);

            if (activePoints.length > 0) {
              const { index } = activePoints[0];
              const clickedLabel = this.chart.data.labels[index];

              if (!this.subYParse[index]) {
                return;
              }

              if (!this.subTitle) {
                // Update title for 2nd level
                this.subTitle = clickedLabel;
              }

              // Check if the category is the main category
              if (this.subYParse[index] && !this.isSubLevel) {
                this.updateChart(index);
                this.isSubLevel = true;
                this.selectedIndex = index;
              }
            }
          },
        },
      });
    },
    changeColors(e) {
      if (!this.chart) {
        return;
      }

      const theme = e.detail.theme;
      this.loadColors();

      // Mise à jour des couleurs dans le graphique
      this.chart.data.datasets.forEach((dataset, i) => {
        dataset.borderColor = this.colorParse[i];
        dataset.backgroundColor = this.colorParse[i];
        dataset.hoverBorderColor = this.colorHover[i];
        dataset.hoverBackgroundColor = this.colorHover[i];
      });

      this.chart.options.scales.x.ticks.color = theme === 'dark' ? '#cecece' : Chart.defaults.color;
      this.chart.options.scales.y.ticks.color = theme === 'dark' ? '#cecece' : Chart.defaults.color;

      this.chart.update('none');
    },
    updateChart(category) {
      const children = this.subYParse[category];

      // If the category doesn't have any children, let's do nothing
      if (!children || children.length === 0) {
        return;
      }

      this.chart.data.labels = this.subXParse[category];
      this.chart.data.datasets[0].data = this.subYParse[category];
      this.chart.update();
    },
    resetSub() {
      this.isSubLevel = false;
      this.subTitle = null;
      this.chart.data.labels = this.xparse[0];
      this.chart.data.datasets[0].data = this.yparse[0];
      this.chart.update();

      this.selectedIndex = -1;
    },
  },
};
</script>
