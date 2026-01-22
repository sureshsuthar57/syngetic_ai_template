import React, { useState, useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';

interface ExpandableSearchProps {
    placeholder?: string;
    onSearch: (term: string) => void;
    className?: string;
}

const ExpandableSearch: React.FC<ExpandableSearchProps> = ({
    placeholder = "Search...",
    onSearch,
    className = ""
}) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Handle click outside to collapse
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                if (searchTerm === '') {
                    setIsExpanded(false);
                }
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [searchTerm]);

    // Focus input when expanded
    useEffect(() => {
        if (isExpanded && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isExpanded]);

    // Handle search term changes
    useEffect(() => {
        onSearch(searchTerm);
    }, [searchTerm, onSearch]);

    const handleExpand = () => {
        setIsExpanded(true);
    };

    const handleCollapse = () => {
        if (searchTerm === '') {
            setIsExpanded(false);
        }
    };

    const handleClear = () => {
        setSearchTerm('');
        // Don't collapse the input, just clear the text
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Escape') {
            handleClear();
        }
    };

    return (
        <div ref={containerRef} className={`relative ${className}`}>
            <div
                className={`
          flex items-center bg-background border border-border rounded-lg transition-all duration-300 ease-in-out
          ${isExpanded ? 'w-64' : 'w-10'}
          h-10
          ${isExpanded ? 'px-3' : 'px-2'}
          hover:border-primary/50 hover:bg-muted/50
          focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20
        `}
            >
                {/* Search Icon - Always visible */}
                <div className="flex items-center justify-center w-6 h-6 flex-shrink-0">
                    <Search className="w-4 h-4 text-muted-foreground" />
                </div>

                {isExpanded && (
                    <>
                        <input
                            ref={inputRef}
                            type="text"
                            value={searchTerm}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyDown}
                            onBlur={handleCollapse}
                            placeholder={placeholder}
                            className="
                flex-1 bg-transparent border-none outline-none focus:border-none focus:outline-none focus:ring-0 active:border-none hover:border-none ring-0 text-foreground placeholder:text-muted-foreground
                transition-all duration-300 ease-in-out
              "
                        />

                        {/* Clear Button - Only show when there's text */}
                        {searchTerm && (
                            <button
                                onClick={handleClear}
                                className="
                  flex items-center justify-center w-6 h-6 rounded-full hover:bg-muted transition-colors duration-200
                  text-muted-foreground hover:text-foreground
                "
                                title="Clear search"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </>
                )}

                {/* Expand Button - Only show when collapsed */}
                {!isExpanded && (
                    <button
                        onClick={handleExpand}
                        className="
              absolute inset-0 w-full h-full flex items-center justify-center
              hover:bg-muted/50 transition-colors duration-200 rounded-lg
              group
            "
                        title="Search"
                    >
                        <Search className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors duration-200" />
                    </button>
                )}
            </div>
        </div>
    );
};

export default ExpandableSearch;
