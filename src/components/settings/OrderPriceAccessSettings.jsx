import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Icon } from '@iconify/react';
import { toast } from 'react-toastify';
import {
    getOrderPriceEditAccessOptions,
    updateOrderPriceEditAccess,
} from '../../services/configService';

const formatRoleLabel = (role = '') =>
    role
        .toString()
        .replace(/_/g, ' ')
        .toLowerCase()
        .replace(/\b\w/g, (ch) => ch.toUpperCase());

export default function OrderPriceAccessSettings() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [roles, setRoles] = useState(['SUPERADMIN', 'ADMIN']);
    const [defaultRoles, setDefaultRoles] = useState(['SUPERADMIN', 'ADMIN']);
    const [employees, setEmployees] = useState([]);

    const [allowedRoles, setAllowedRoles] = useState(['SUPERADMIN', 'ADMIN']);
    const [allowedEmployees, setAllowedEmployees] = useState([]);
    const [savedSnapshot, setSavedSnapshot] = useState({ roles: [], employees: [] });

    const [staffSearch, setStaffSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('ALL');

    const loadOptions = useCallback(async () => {
        setLoading(true);
        try {
            const res = await getOrderPriceEditAccessOptions();
            if (res?.success && res.data) {
                const d = res.data;
                const dRoles = d.defaultRoles || ['SUPERADMIN', 'ADMIN'];
                const nextRoles = d.allowedRoles || dRoles;
                const nextEmps = (d.allowedEmployees || []).map(String);

                setRoles(d.roles || dRoles);
                setDefaultRoles(dRoles);
                setEmployees(d.employees || []);
                setAllowedRoles(nextRoles);
                setAllowedEmployees(nextEmps);
                setSavedSnapshot({
                    roles: [...nextRoles].sort(),
                    employees: [...nextEmps].sort(),
                });
            }
        } catch (err) {
            toast.error(err?.message || 'Failed to load order price access settings');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadOptions();
    }, [loadOptions]);

    const toggleRole = (role) => {
        if (defaultRoles.includes(role)) return;
        setAllowedRoles((prev) =>
            prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
        );
    };

    const toggleEmployee = (empId) => {
        const idStr = String(empId);
        setAllowedEmployees((prev) =>
            prev.includes(idStr) ? prev.filter((id) => id !== idStr) : [...prev, idStr]
        );
    };

    const isDirty = useMemo(() => {
        const curRoles = [...allowedRoles].sort();
        const curEmps = [...allowedEmployees].sort();
        return (
            JSON.stringify(curRoles) !== JSON.stringify(savedSnapshot.roles) ||
            JSON.stringify(curEmps) !== JSON.stringify(savedSnapshot.employees)
        );
    }, [allowedRoles, allowedEmployees, savedSnapshot]);

    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await updateOrderPriceEditAccess({
                allowedRoles,
                allowedEmployees,
            });
            if (res?.success) {
                const nextRoles = res.data?.allowedRoles || allowedRoles;
                const nextEmps = (res.data?.allowedEmployees || allowedEmployees).map(String);
                setAllowedRoles(nextRoles);
                setAllowedEmployees(nextEmps);
                setSavedSnapshot({
                    roles: [...nextRoles].sort(),
                    employees: [...nextEmps].sort(),
                });
                toast.success('Order price edit permissions updated successfully');
            }
        } catch (err) {
            toast.error(err?.message || 'Failed to save order price edit access');
        } finally {
            setSaving(false);
        }
    };

    const handleReset = () => {
        setAllowedRoles([...savedSnapshot.roles]);
        setAllowedEmployees([...savedSnapshot.employees]);
    };

    const filteredEmployees = useMemo(() => {
        const q = staffSearch.trim().toLowerCase();
        return employees.filter((emp) => {
            if (roleFilter !== 'ALL' && emp.EmployeeType !== roleFilter) return false;
            if (!q) return true;
            return (
                (emp.employeeName || '').toLowerCase().includes(q) ||
                (emp.username || '').toLowerCase().includes(q) ||
                (emp.employeeCode || '').toLowerCase().includes(q) ||
                (emp.EmployeeType || '').toLowerCase().includes(q) ||
                (emp.department || '').toLowerCase().includes(q)
            );
        });
    }, [employees, staffSearch, roleFilter]);

    const selectableRoles = useMemo(
        () => roles.filter((r) => !defaultRoles.includes(r)),
        [roles, defaultRoles]
    );

    if (loading) {
        return (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-12 flex items-center justify-center gap-2 text-slate-400 text-xs font-semibold">
                <Icon icon="lucide:loader-2" className="animate-spin text-lg text-[#2980B9]" />
                <span>Loading order price edit access settings...</span>
            </div>
        );
    }

    return (
        <div className="space-y-5">
            {/* Info Banner */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="space-y-1">
                    <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                        <Icon icon="lucide:badge-indian-rupee" className="text-[#2980B9] text-lg" />
                        Order Creation Price Edit Permissions
                    </h2>
                    <p className="text-[11px] text-slate-500 font-medium max-w-2xl">
                        Allow selected roles or individual staff members to edit product prices{' '}
                        <span className="font-bold text-slate-700">only while creating a new order</span>{' '}
                        (with options for <span className="font-semibold">This Order Only</span> or{' '}
                        <span className="font-semibold">Update Permanently for Customer</span>).
                        Old saved orders are never modified.
                    </p>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
                    {isDirty && (
                        <button
                            type="button"
                            onClick={handleReset}
                            disabled={saving}
                            className="px-4 py-2 text-xs font-bold text-slate-500 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-all disabled:opacity-50"
                        >
                            Reset
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving || !isDirty}
                        className="px-5 py-2 text-xs font-bold text-white bg-[#2980B9] hover:bg-[#2471A3] rounded-xl transition-all shadow-xs flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {saving ? (
                            <>
                                <Icon icon="lucide:loader-2" className="animate-spin text-sm" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Icon icon="lucide:save" className="text-sm" />
                                Save Access Rules
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Section 1: Role-Based Access */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5 space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                            <Icon icon="lucide:shield-check" className="text-[#2980B9] text-base" />
                            Access by Role
                        </h3>
                        <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                            Grant permission to every active staff member in a role. Super Admin and Admin are enabled by default.
                        </p>
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-[#1F618D] border border-blue-100">
                        {allowedRoles.length} Active Role{allowedRoles.length !== 1 ? 's' : ''}
                    </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {roles.map((role) => {
                        const isLocked = defaultRoles.includes(role);
                        const isChecked = isLocked || allowedRoles.includes(role);
                        const memberCount = employees.filter((e) => e.EmployeeType === role).length;

                        return (
                            <button
                                key={role}
                                type="button"
                                onClick={() => toggleRole(role)}
                                disabled={isLocked}
                                className={`flex items-center justify-between p-3.5 rounded-xl border text-left transition-all ${
                                    isChecked
                                        ? isLocked
                                            ? 'bg-emerald-50/50 border-emerald-200 cursor-default'
                                            : 'bg-[#eaf4fb]/70 border-[#2980B9]/40 shadow-2xs'
                                        : 'bg-slate-50/60 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                                }`}
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div
                                        className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${
                                            isChecked
                                                ? isLocked
                                                    ? 'bg-emerald-500 border-emerald-500'
                                                    : 'bg-[#2980B9] border-[#2980B9]'
                                                : 'bg-white border-slate-300'
                                        }`}
                                    >
                                        {isChecked && <Icon icon="lucide:check" className="text-white text-xs" />}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-xs font-bold text-slate-800 truncate">
                                            {formatRoleLabel(role)}
                                        </div>
                                        <div className="text-[10px] font-semibold text-slate-400">
                                            {memberCount} staff member{memberCount !== 1 ? 's' : ''}
                                        </div>
                                    </div>
                                </div>
                                {isLocked ? (
                                    <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                                        Default
                                    </span>
                                ) : isChecked ? (
                                    <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#2980B9]/10 text-[#1F618D] shrink-0">
                                        Allowed
                                    </span>
                                ) : null}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Section 2: Individual Staff Access */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                            <Icon icon="lucide:users" className="text-[#2980B9] text-base" />
                            Access by Specific Staff Member
                        </h3>
                        <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                            Grant price edit access to individual staff members even if their role does not have access.
                        </p>
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 shrink-0">
                        {allowedEmployees.length} Individual{allowedEmployees.length !== 1 ? 's' : ''} Selected
                    </span>
                </div>

                <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Icon icon="lucide:search" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
                        <input
                            type="text"
                            value={staffSearch}
                            onChange={(e) => setStaffSearch(e.target.value)}
                            placeholder="Search staff by name, username, code, or department..."
                            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-[#2980B9]"
                        />
                    </div>
                    <select
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                        className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none focus:border-[#2980B9] sm:w-44"
                    >
                        <option value="ALL">All Roles</option>
                        {roles.map((r) => (
                            <option key={r} value={r}>
                                {formatRoleLabel(r)}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="sticky top-0 bg-slate-50 z-10 border-b border-slate-100">
                            <tr className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                <th className="py-3 px-5">Staff Member</th>
                                <th className="py-3 px-4">Role</th>
                                <th className="py-3 px-4">Department</th>
                                <th className="py-3 px-5 text-right">Order Price Edit</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                            {filteredEmployees.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="py-10 text-center text-slate-400 font-medium">
                                        No matching staff members found.
                                    </td>
                                </tr>
                            ) : (
                                filteredEmployees.map((emp) => {
                                    const empId = String(emp._id);
                                    const viaDefaultRole = defaultRoles.includes(emp.EmployeeType);
                                    const viaSelectedRole = !viaDefaultRole && allowedRoles.includes(emp.EmployeeType);
                                    const explicitlyAllowed = allowedEmployees.includes(empId);
                                    const hasEffectiveAccess = viaDefaultRole || viaSelectedRole || explicitlyAllowed;

                                    return (
                                        <tr key={empId} className="hover:bg-slate-50/70 transition-colors">
                                            <td className="py-3.5 px-5">
                                                <div className="font-bold text-slate-800">{emp.employeeName}</div>
                                                <div className="text-[10px] text-slate-400 font-medium">
                                                    @{emp.username}
                                                    {emp.employeeCode ? ` · ${emp.employeeCode}` : ''}
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                                                    {formatRoleLabel(emp.EmployeeType)}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-500 font-medium">
                                                {emp.department || '—'}
                                            </td>
                                            <td className="py-3.5 px-5 text-right">
                                                <div className="inline-flex items-center justify-end gap-2.5">
                                                    {viaDefaultRole ? (
                                                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                            Default Admin
                                                        </span>
                                                    ) : viaSelectedRole ? (
                                                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-[#1F618D] border border-blue-200">
                                                            Via Role
                                                        </span>
                                                    ) : null}

                                                    <button
                                                        type="button"
                                                        disabled={viaDefaultRole}
                                                        onClick={() => toggleEmployee(empId)}
                                                        title={
                                                            viaDefaultRole
                                                                ? 'Super Admin and Admin always have access'
                                                                : viaSelectedRole
                                                                    ? 'Already enabled via role (toggle to also save individual override)'
                                                                    : 'Toggle price edit access for this staff member'
                                                        }
                                                        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                                            viaDefaultRole
                                                                ? 'bg-emerald-500 opacity-75 cursor-not-allowed'
                                                                : explicitlyAllowed
                                                                    ? 'bg-[#2980B9] cursor-pointer'
                                                                    : viaSelectedRole
                                                                        ? 'bg-[#2980B9]/50 cursor-pointer'
                                                                        : 'bg-slate-200 cursor-pointer'
                                                        }`}
                                                    >
                                                        <span
                                                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                                                                hasEffectiveAccess ? 'translate-x-5' : 'translate-x-0'
                                                            }`}
                                                        />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {selectableRoles.length > 0 && (
                    <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 text-[10px] font-medium text-slate-500 flex items-center gap-1.5">
                        <Icon icon="lucide:info" className="text-slate-400 text-xs shrink-0" />
                        <span>
                            Permission applies only while creating a new order. Users without this permission see locked prices (automatically using each customer&apos;s saved price if available).
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}
