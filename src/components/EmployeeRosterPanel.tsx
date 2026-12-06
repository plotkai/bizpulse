import React, { useState } from 'react';
import { Users, Plus, Trash2 } from 'lucide-react';
import {
  CurrencyConfig,
  EmployeeDepartment,
  EmployeeRole,
} from '../types/model';
import { formatCurrency, uid } from '../utils/format';

interface EmployeeRosterPanelProps {
  employees: EmployeeRole[];
  currency: CurrencyConfig;
  totalPayrollMonthly: number;
  totalHeadcount: number;
  onChangeEmployees: (next: EmployeeRole[]) => void;
}

const DEPT_LABELS: Record<EmployeeDepartment, string> = {
  opex: 'OpEx / Admin / Eng',
  cogs: 'COGS / Direct Delivery',
  marketing: 'Sales & Marketing',
};

export const EmployeeRosterPanel: React.FC<EmployeeRosterPanelProps> = ({
  employees,
  currency,
  totalPayrollMonthly,
  totalHeadcount,
  onChangeEmployees,
}) => {
  const [title, setTitle] = useState('');
  const [count, setCount] = useState('1');
  const [salary, setSalary] = useState('');
  const [benefitsPct, setBenefitsPct] = useState('10');
  const [department, setDepartment] = useState<EmployeeDepartment>('opex');
  const [notes, setNotes] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const next: EmployeeRole = {
      id: uid('emp'),
      title: title.trim(),
      count: Math.max(1, Number(count) || 1),
      monthlySalaryPerEmployee: Math.max(0, Number(salary) || 0),
      benefitsAndTaxPct: Math.max(0, Number(benefitsPct) || 0),
      department,
      notes: notes.trim() || undefined,
    };
    onChangeEmployees([...employees, next]);
    setTitle('');
    setCount('1');
    setSalary('');
    setNotes('');
  };

  const updateEmployee = (id: string, patch: Partial<EmployeeRole>) => {
    onChangeEmployees(
      employees.map((emp) => (emp.id === id ? { ...emp, ...patch } : emp))
    );
  };

  const removeEmployee = (id: string) => {
    onChangeEmployees(employees.filter((emp) => emp.id !== id));
  };

  const roleTotal = (emp: EmployeeRole) =>
    Math.max(0, emp.count) *
    Math.max(0, emp.monthlySalaryPerEmployee) *
    (1 + Math.max(0, emp.benefitsAndTaxPct) / 100);

  return (
    <div className="mb-5 rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/25">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
            Employee Salary Roster ({totalHeadcount} staff ·{' '}
            {formatCurrency(totalPayrollMonthly, currency)}/mo)
          </h3>
        </div>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Flows into COGS, Marketing, or OpEx by department
        </span>
      </div>

      {/* Existing Employees */}
      {employees.length > 0 ? (
        <div className="mt-3 space-y-2.5">
          {employees.map((emp) => (
            <div
              key={emp.id}
              className="rounded-xl border border-indigo-100 bg-white p-3.5 shadow-2xs dark:border-slate-700 dark:bg-slate-800/80"
            >
              {/* Row 1: Role Title, Department & Monthly Total */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 w-full flex-1 flex-wrap items-center gap-2 sm:w-auto">
                  <input
                    type="text"
                    value={emp.title}
                    onChange={(e) =>
                      updateEmployee(emp.id, { title: e.target.value })
                    }
                    aria-label="Role title"
                    className="min-w-0 w-full flex-1 rounded-lg border border-indigo-200 bg-indigo-50/20 px-2.5 py-1.5 text-sm font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-white sm:w-auto sm:min-w-[160px]"
                  />
                  <select
                    value={emp.department}
                    onChange={(e) =>
                      updateEmployee(emp.id, {
                        department: e.target.value as EmployeeDepartment,
                      })
                    }
                    aria-label="Department"
                    className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                  >
                    <option value="opex">{DEPT_LABELS.opex}</option>
                    <option value="cogs">{DEPT_LABELS.cogs}</option>
                    <option value="marketing">{DEPT_LABELS.marketing}</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-slate-100 px-2.5 py-1 text-right dark:bg-slate-900">
                    <span className="text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                      Total/Mo{' '}
                    </span>
                    <span className="mono-num text-sm font-bold text-slate-900 dark:text-slate-100">
                      {formatCurrency(roleTotal(emp), currency)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeEmployee(emp.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 cursor-pointer"
                    title="Remove role"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Row 2: Comfortable Labeled Numeric Inputs */}
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Headcount (Staff Qty)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={emp.count}
                    onChange={(e) =>
                      updateEmployee(emp.id, {
                        count: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mono-num mt-1 w-full rounded-lg border-2 border-indigo-200 bg-indigo-50/20 px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-indigo-500/40 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Monthly Salary / Staff ({currency.symbol.trim()})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={emp.monthlySalaryPerEmployee}
                    onChange={(e) =>
                      updateEmployee(emp.id, {
                        monthlySalaryPerEmployee: Math.max(
                          0,
                          Number(e.target.value) || 0
                        ),
                      })
                    }
                    className="mono-num mt-1 w-full rounded-lg border-2 border-indigo-200 bg-indigo-50/20 px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-indigo-500/40 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Benefits / PF / Tax (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="any"
                    value={emp.benefitsAndTaxPct}
                    onChange={(e) =>
                      updateEmployee(emp.id, {
                        benefitsAndTaxPct: Math.max(
                          0,
                          Number(e.target.value) || 0
                        ),
                      })
                    }
                    className="mono-num mt-1 w-full rounded-lg border-2 border-indigo-200 bg-indigo-50/20 px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-indigo-500/40 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {emp.notes && (
                <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                  {emp.notes}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-2 rounded-lg border border-dashed border-indigo-200 bg-white/70 px-3 py-2 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400">
          No employees added yet (solo/automated). Add roles below if you have salaried staff.
        </div>
      )}

      {/* Spacious Add Employee Form */}
      <form
        onSubmit={handleAdd}
        className="mt-3.5 space-y-3 rounded-xl border border-indigo-200/70 bg-white p-4 shadow-2xs dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
          Add New Employee Role
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Role / Job Title *
            </label>
            <input
              type="text"
              placeholder="e.g. Line Cook, Delivery Coordinator, Sales Rep"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Department Cost Bucket
            </label>
            <select
              value={department}
              onChange={(e) =>
                setDepartment(e.target.value as EmployeeDepartment)
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="opex">OpEx / Admin / Engineering</option>
              <option value="cogs">COGS / Direct Kitchen / Fulfillment</option>
              <option value="marketing">Sales & Marketing (CAC)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Headcount (Count)
            </label>
            <input
              type="number"
              min={1}
              step={1}
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className="mono-num mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Monthly Salary / Staff ({currency.symbol.trim()})
            </label>
            <input
              type="number"
              min={0}
              step="any"
              placeholder="e.g. 20000"
              value={salary}
              onChange={(e) => setSalary(e.target.value)}
              className="mono-num mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Benefits / PF / Tax (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              step="any"
              value={benefitsPct}
              onChange={(e) => setBenefitsPct(e.target.value)}
              className="mono-num mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="text"
            placeholder="Optional role notes (e.g. shift timing, responsibilities)..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-w-0 w-full flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          />

          <button
            type="submit"
            disabled={!title.trim()}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-40 sm:w-auto cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Staff Role
          </button>
        </div>
      </form>
    </div>
  );
};
