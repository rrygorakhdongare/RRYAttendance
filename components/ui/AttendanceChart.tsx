import React from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ChartData,
} from 'chart.js';
import { Card } from './Card';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

export const options = {
  responsive: true,
  plugins: {
    legend: {
      position: 'top' as const,
    },
    title: {
      display: true,
      text: 'Last 7 Days Attendance Trend',
      font: {
          size: 18,
      },
      color: '#111827', // Use your color scheme, this is text-gray-900
    },
  },
  scales: {
    x: {
      stacked: true,
    },
    y: {
      stacked: true,
    },
  },
};

interface AttendanceChartProps {
    data: ChartData<'bar'>;
}

export const AttendanceChart: React.FC<AttendanceChartProps> = ({ data }) => {
    // A bit of a hack to make title color work in dark mode
    const isDarkMode = document.documentElement.classList.contains('dark') || // Or however you detect dark mode
                      (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    
    const chartOptions = {
        ...options,
        plugins: {
            ...options.plugins,
            title: {
                ...options.plugins.title,
                color: isDarkMode ? '#f9fafb' : '#111827', // gray-50 / gray-900
            },
            legend: {
                ...options.plugins.legend,
                labels: {
                    color: isDarkMode ? '#d1d5db' : '#4b5563', // gray-300 / gray-600
                }
            }
        },
        scales: {
            x: {
                stacked: true,
                ticks: { color: isDarkMode ? '#d1d5db' : '#4b5563' },
                grid: { color: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' },
            },
            y: {
                stacked: true,
                ticks: { color: isDarkMode ? '#d1d5db' : '#4b5563' },
                grid: { color: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' },
            },
        }
    };

    return (
        <Card>
            <Bar options={chartOptions} data={data} />
        </Card>
    );
};