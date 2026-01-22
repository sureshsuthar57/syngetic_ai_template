import * as React from "react"
import ReactSelect, { Props as ReactSelectProps, components } from "react-select"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export interface MultiSelectOption {
    value: string
    label: string
    avatar?: string
    email?: string
}

interface MultiSelectProps extends Omit<ReactSelectProps<MultiSelectOption, true>, 'value' | 'onChange'> {
    value?: string[]
    onChange?: (value: string[]) => void
    placeholder?: string
    className?: string
    closeMenuOnSelect?: boolean
}

// Custom Option component to display user information
const CustomOption = (props: any) => {
    const { data, isFocused } = props
    return (
        <components.Option {...props}>
            <div className="flex items-center space-x-3">
                {data.avatar && (
                    <Avatar className="w-6 h-6">
                        <AvatarImage src={data.avatar} />
                        <AvatarFallback className="text-xs">
                            {data.label.split(' ').map((n: string) => n[0]).join('')}
                        </AvatarFallback>
                    </Avatar>
                )}
                <div className="flex-1">
                    <div className="text-sm font-medium">{data.label}</div>
                    {data.email && (
                        <div className="text-xs text-muted-foreground">{data.email}</div>
                    )}
                </div>
            </div>
        </components.Option>
    )
}

// Custom MultiValue component to display selected users
const CustomMultiValue = (props: any) => {
    const { data } = props
    return (
        <components.MultiValue {...props}>
            <div className="flex items-center space-x-2">
                {data.avatar && (
                    <Avatar className="w-4 h-4">
                        <AvatarImage src={data.avatar} />
                        <AvatarFallback className="text-xs">
                            {data.label.split(' ').map((n: string) => n[0]).join('')}
                        </AvatarFallback>
                    </Avatar>
                )}
                <span className="text-sm">{data.label}</span>
            </div>
        </components.MultiValue>
    )
}

const MultiSelect = React.forwardRef<any, MultiSelectProps>(
    ({ value = [], onChange, placeholder = "Select options...", className, closeMenuOnSelect = true, ...props }, ref) => {
        const handleChange = (selectedOptions: any) => {
            const selectedValues = selectedOptions ? selectedOptions.map((option: MultiSelectOption) => option.value) : []
            onChange?.(selectedValues)
        }

        const selectedOptions = value.map(v => {
            const option = props.options?.find(opt => 
                'value' in opt && opt.value === v
            ) as MultiSelectOption
            return option
        }).filter(Boolean)

        return (
            <ReactSelect
                ref={ref}
                isMulti
                value={selectedOptions}
                onChange={handleChange}
                placeholder={placeholder}
                closeMenuOnSelect={closeMenuOnSelect}
                className={cn("w-full", className)}
                classNamePrefix="react-select"
                components={{
                    Option: CustomOption,
                    MultiValue: CustomMultiValue
                }}
                styles={{
                    control: (provided, state) => ({
                        ...provided,
                        minHeight: '40px',
                        border: state.isFocused ? '2px solid hsl(var(--ring))' : '1px solid hsl(var(--input))',
                        borderRadius: '6px',
                        backgroundColor: 'hsl(var(--background))',
                        boxShadow: state.isFocused ? '0 0 0 2px hsl(var(--ring) / 0.2)' : 'none',
                        '&:hover': {
                            borderColor: 'hsl(var(--input))'
                        }
                    }),
                    menu: (provided) => ({
                        ...provided,
                        backgroundColor: 'hsl(var(--popover))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '6px',
                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -1px rgb(0 0 0 / 0.06)',
                        zIndex: 50
                    }),
                    option: (provided, state) => ({
                        ...provided,
                        backgroundColor: state.isFocused ? 'hsl(var(--accent))' : 'transparent',
                        color: state.isFocused ? 'hsl(var(--accent-foreground))' : 'hsl(var(--foreground))',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        '&:hover': {
                            backgroundColor: 'hsl(var(--accent))',
                            color: 'hsl(var(--accent-foreground))'
                        }
                    }),
                    multiValue: (provided) => ({
                        ...provided,
                        backgroundColor: 'hsl(var(--secondary))',
                        borderRadius: '4px',
                        padding: '2px 6px'
                    }),
                    multiValueLabel: (provided) => ({
                        ...provided,
                        color: 'hsl(var(--secondary-foreground))',
                        fontSize: '14px',
                        padding: 0
                    }),
                    multiValueRemove: (provided) => ({
                        ...provided,
                        color: 'hsl(var(--secondary-foreground))',
                        '&:hover': {
                            backgroundColor: 'hsl(var(--destructive))',
                            color: 'hsl(var(--destructive-foreground))'
                        }
                    }),
                    placeholder: (provided) => ({
                        ...provided,
                        color: 'hsl(var(--muted-foreground))'
                    }),
                    singleValue: (provided) => ({
                        ...provided,
                        color: 'hsl(var(--foreground))'
                    }),
                    input: (provided) => ({
                        ...provided,
                        color: 'hsl(var(--foreground))'
                    })
                }}
                {...props}
            />
        )
    }
)

MultiSelect.displayName = "MultiSelect"

export { MultiSelect }
