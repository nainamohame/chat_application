import { useState } from "react";
import { Search, Check } from "lucide-react";
import { useUsers } from "../hooks/useUsers";

interface Props {
    selectedIds: number[];
    onToggle: (userId: number) => void;
    excludeIds?: number[];
}

const initials = (name: string) =>
    name
        .split(" ")
        .map((s) => s[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase();

const UserPicker = ({ selectedIds, onToggle, excludeIds = [] }: Props) => {
    const { data: users, isLoading } = useUsers();
    const [query, setQuery] = useState("");

    const filtered = (users || [])
        .filter((u) => !excludeIds.includes(u.id))
        .filter(
            (u) =>
                u.name.toLowerCase().includes(query.toLowerCase()) ||
                u.email.toLowerCase().includes(query.toLowerCase())
        );

    return (
        <div className="flex flex-col h-full">
            <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search users..."
                    className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                />
            </div>
            <div className="flex-1 overflow-y-auto border border-gray-200 rounded-lg">
                {isLoading && <p className="p-3 text-sm text-gray-500">Loading...</p>}
                {!isLoading && filtered.length === 0 && (
                    <p className="p-3 text-sm text-gray-500">No users.</p>
                )}
                {filtered.map((u) => {
                    const selected = selectedIds.includes(u.id);
                    return (
                        <button
                            key={u.id}
                            type="button"
                            onClick={() => onToggle(u.id)}
                            className={`w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 transition border-b border-gray-100 text-left ${selected ? "bg-blue-50" : ""
                                }`}
                        >
                            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-semibold text-sm">
                                {initials(u.name)}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold truncate">{u.name}</p>
                                <p className="text-xs text-gray-500 truncate">{u.email}</p>
                            </div>
                            {selected && <Check className="w-5 h-5 text-blue-600" />}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default UserPicker;
