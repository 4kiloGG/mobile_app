import { departmentEnum } from '@/schemas/profile';
import { getBatchYearOptions } from '@/utils/ethiopian-calendar';

export const departmentOptions = departmentEnum.options.map(department => ({
  label: department.charAt(0).toUpperCase() + department.slice(1).replace(/_/g, ' '),
  value: department,
}));

export const batchYearOptions = getBatchYearOptions();
