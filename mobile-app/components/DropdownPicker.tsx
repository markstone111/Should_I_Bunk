import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, FlatList } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';

interface DropdownPickerProps {
  label: string;
  value: string;
  options: string[];
  onValueChange: (value: string) => void;
}

export function DropdownPicker({ label, value, options, onValueChange }: DropdownPickerProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const { isDarkMode } = useApp();

  const handleSelect = (option: string) => {
    onValueChange(option);
    setModalVisible(false);
  };

  const renderOption = ({ item }: { item: string }) => (
    <TouchableOpacity
      style={[styles.option, item === value && styles.selectedOption]}
      onPress={() => handleSelect(item)}
      activeOpacity={0.7}
    >
      <Text
        style={[styles.optionText, item === value && styles.selectedOptionText]}
        textBreakStrategy="simple"
      >
        {`${item}\u00A0\u00A0`}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={[styles.label, isDarkMode && styles.darkText]} textBreakStrategy="simple">
        {`${label}\u00A0\u00A0`}
      </Text>
      <TouchableOpacity
        style={[styles.picker, isDarkMode && styles.darkPicker]}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.7}
      >
        <Text
          style={[styles.pickerText, isDarkMode && styles.darkText]}
          numberOfLines={1}
          textBreakStrategy="simple"
        >
          {`${value}\u00A0\u00A0`}
        </Text>
        <ChevronDown size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, isDarkMode && styles.darkModalContent]}>
            <Text
              style={[styles.modalTitle, isDarkMode && styles.darkText]}
              textBreakStrategy="simple"
            >
              {`${label}\u00A0\u00A0`}
            </Text>
            <FlatList
              data={options}
              renderItem={renderOption}
              keyExtractor={(item) => item}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  darkText: {
    color: '#FFFFFF',
  },
  picker: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  darkPicker: {
    backgroundColor: '#1F2937',
    borderColor: '#374151',
  },
  pickerText: {
    flex: 1,
    fontSize: 16,
    color: '#374151',
    marginRight: 8,
    paddingRight: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 20,
    width: '88%',
    maxWidth: 360,
    maxHeight: '65%',
  },
  darkModalContent: {
    backgroundColor: '#1F2937',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 15,
    textAlign: 'center',
  },
  option: {
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 6,
  },
  selectedOption: {
    backgroundColor: '#3B82F6',
  },
  optionText: {
    fontSize: 15,
    color: '#374151',
    textAlign: 'center',
    paddingHorizontal: 4,
  },
  selectedOptionText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});