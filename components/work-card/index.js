Component({
  properties: {
    work: {
      type: Object,
      value: {},
    },
  },
  methods: {
    onTap() {
      const { work } = this.data;
      if (!work || !work._id) return;
      this.triggerEvent('open', { id: work._id, work });
    },
  },
});
